import { Request, Response } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import User from '../models/User';
import Employee from '../models/Employee';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_TIME_MINUTES = 15;
const MAX_REFRESH_TOKENS_PER_USER = 5;

// Hash refresh token before storing in DB
const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

const issueTokens = (userId: string) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) throw new Error('JWT_SECRET is not defined');

  const refreshSecret = process.env.REFRESH_TOKEN_SECRET;
  if (!refreshSecret) throw new Error('REFRESH_TOKEN_SECRET is not defined');

  const jwtOptions: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN as SignOptions['expiresIn']) || '15m',
  };

  const accessToken = jwt.sign({ userId }, jwtSecret, jwtOptions);
  const refreshToken = jwt.sign({ userId }, refreshSecret, { expiresIn: '30d' });

  return { accessToken, refreshToken };
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password required' });

    const user = await User.findOne({ email }).select('+password');
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      return res.status(423).json({ error: `Account locked. Try again in ${minutesLeft} minutes.` });
    }

    if (!user.isActive)
      return res.status(401).json({ error: 'Account disabled' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockedUntil = new Date(Date.now() + LOCK_TIME_MINUTES * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Reset on success
    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    user.lastLogin = new Date();

    const { accessToken, refreshToken } = issueTokens(user._id.toString());

    // Hash refresh token before storing in DB
    const hashedRefreshToken = hashToken(refreshToken);
    if (user.refreshTokens.length >= MAX_REFRESH_TOKENS_PER_USER) {
      user.refreshTokens.shift();
    }
    user.refreshTokens.push(hashedRefreshToken); // store hashed ✅
    await user.save();

    const employee = await Employee.findById(user.employeeId)
      .populate('roleId')
      .populate('shopIds')
      .populate('departmentId');

    // Send plain refresh token in cookie — not the hash
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      token: accessToken,
      user: {
        id: user._id,
        email: user.email,
        permissions: user.permissions,
        isActive: user.isActive,
      },
      employee: employee || null,
    });
  } catch (error: any) {
    console.error('LOGIN ERROR:', error.stack);
    return res.status(500).json({ error: error.message });
  }
};

export const refresh = async (req: Request, res: Response) => {
  try {
    const incomingToken = req.cookies?.refreshToken;
    if (!incomingToken)
      return res.status(401).json({ error: 'No refresh token provided' });

    const refreshSecret = process.env.REFRESH_TOKEN_SECRET;
    if (!refreshSecret) throw new Error('REFRESH_TOKEN_SECRET is not defined');

    let decoded: any;
    try {
      decoded = jwt.verify(incomingToken, refreshSecret);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive)
      return res.status(401).json({ error: 'User not found or inactive' });

    // Hash incoming token and compare with stored hashes
    const hashedIncoming = hashToken(incomingToken);
    const matchIndex = user.refreshTokens.indexOf(hashedIncoming);
    if (matchIndex === -1)
      return res.status(401).json({ error: 'Refresh token not recognized' });

    // Rotate — remove old hash, add new hash
    user.refreshTokens.splice(matchIndex, 1);
    const { accessToken, refreshToken: newRefreshToken } = issueTokens(user._id.toString());
    const hashedNewToken = hashToken(newRefreshToken);

    if (user.refreshTokens.length >= MAX_REFRESH_TOKENS_PER_USER) {
      user.refreshTokens.shift();
    }
    user.refreshTokens.push(hashedNewToken); // store hashed ✅
    await user.save();

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.json({ token: accessToken });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const incomingToken = req.cookies?.refreshToken;
    if (!incomingToken) {
      res.clearCookie('refreshToken');
      return res.json({ message: 'Logged out' });
    }

    const refreshSecret = process.env.REFRESH_TOKEN_SECRET;
    if (!refreshSecret) throw new Error('REFRESH_TOKEN_SECRET is not defined');

    let decoded: any;
    try {
      decoded = jwt.verify(incomingToken, refreshSecret);
    } catch {
      res.clearCookie('refreshToken');
      return res.json({ message: 'Logged out' });
    }

    const user = await User.findById(decoded.userId);
    if (user) {
      // Hash incoming and remove matching hash from DB
      const hashedIncoming = hashToken(incomingToken);
      user.refreshTokens = user.refreshTokens.filter(t => t !== hashedIncoming);
      await user.save();
    }

    res.clearCookie('refreshToken');
    return res.json({ message: 'Logged out successfully' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const getMe = async (req: any, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

    const employee = await Employee.findById(req.user.employeeId)
      .populate('roleId')
      .populate('shopIds')
      .populate('departmentId');

    return res.json({
      user: {
        id: req.user._id,
        email: req.user.email,
        permissions: req.user.permissions,
        isActive: req.user.isActive,
      },
      employee: employee || null,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};