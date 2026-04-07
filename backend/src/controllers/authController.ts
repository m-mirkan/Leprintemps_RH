import { Request, Response } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import User from '../models/User';
import Employee from '../models/Employee';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_TIME_MINUTES = 15;

// -----------------------------
// LOGIN CONTROLLER
// -----------------------------
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user and include password
    const user = await User.findOne({ email }).select('+password');
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    // Check account lock
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      return res.status(423).json({ error: `Account locked. Try again in ${minutesLeft} minutes.` });
    }

    // Check if account is active
    if (!user.isActive) return res.status(401).json({ error: 'Account disabled' });

    // Verify password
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

    // Reset failed attempts on successful login
    user.failedLoginAttempts = 0;
    user.lockedUntil = undefined;
    user.lastLogin = new Date();
    await user.save();

    // Fetch employee data
    const employee = await Employee.findById(user.employeeId)
      .populate('roleId')
      .populate('shopIds')
      .populate('departmentId');

    // Ensure JWT_SECRET exists
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET is not defined');

    // JWT payload
    const payload = { userId: user._id.toString() };

    // JWT options with type-safe expiresIn
    const jwtOptions: SignOptions = {
      expiresIn: process.env.JWT_EXPIRES_IN as SignOptions['expiresIn'] || '8h'
    };

    // Sign JWT
    const token = jwt.sign(payload, secret, jwtOptions);

    return res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        permissions: user.permissions,
        isActive: user.isActive,
      },
      employee: employee
        ? {
            id: employee._id,
            fullName: employee.fullName,
            picture: employee.picture,
            role: employee.roleId,
            shops: employee.shopIds,
            department: employee.departmentId,
            status: employee.status,
            profile: employee.profile,
          }
        : null,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// -----------------------------
// LOGOUT CONTROLLER
// -----------------------------
export const logout = async (_req: Request, res: Response) => {
  // JWT is stateless — client deletes the token
  return res.json({ message: 'Logged out successfully' });
};

// -----------------------------
// GET ME CONTROLLER
// -----------------------------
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
      },
      employee,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};