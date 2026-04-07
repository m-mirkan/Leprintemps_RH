import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Employee from '../models/Employee';

// Extend Express Request to include user
export interface AuthRequest extends Request {
  user?: any;
  employee?: any;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);

    // Find user
    const user = await User.findById(decoded.userId).select('+password');
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return res.status(423).json({ error: 'Account temporarily locked' });
    }

    // Get linked employee
    const employee = await Employee.findById(user.employeeId);
    if (!employee || !employee.isActive) {
      return res.status(401).json({ error: 'Employee not found or inactive' });
    }

    // Attach to request
    req.user = user;
    req.employee = employee;

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Check specific permission
export const hasPermission = (module: string, action: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const modulePerms = user.permissions?.[module];
    if (!modulePerms || !modulePerms[action]) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    next();
  };
};

// Check shop access
export const hasShopAccess = (shopId: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const employee = req.employee;
    if (!employee) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Empty shopIds = GENERAL_BOSS = access to all shops
    if (employee.shopIds.length === 0) {
      return next();
    }

    // Check if shopId is in their allowed shops
    const hasAccess = employee.shopIds
      .map((id: any) => id.toString())
      .includes(shopId);

    if (!hasAccess) {
      return res.status(403).json({ error: 'No access to this shop' });
    }

    next();
  };
};