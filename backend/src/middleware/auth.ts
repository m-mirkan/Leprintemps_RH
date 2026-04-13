import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import Employee from '../models/Employee';

export interface AuthRequest extends Request {
  user?: any;
  employee?: any;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive)
      return res.status(401).json({ error: 'User not found or inactive' });

    if (user.lockedUntil && user.lockedUntil > new Date())
      return res.status(423).json({ error: 'Account temporarily locked' });

    const emp = await Employee.findById(user.employeeId);
    if (!emp || !emp.isActive)
      return res.status(401).json({ error: 'Employee not found or inactive' });

    req.user = user;
    req.employee = emp;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const hasPermission = (module: string, action: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Not authenticated' });

    const modulePerms = user.permissions?.[module];
    if (!modulePerms || !modulePerms[action])
      return res.status(403).json({ error: 'Permission denied' });

    next();
  };
};

export const hasShopAccess = (shopParamName: string = 'shopId') => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const emp = req.employee;
    if (!emp) return res.status(401).json({ error: 'Not authenticated' });

    if (!emp.shopIds || emp.shopIds.length === 0) return next();

    const shopId = req.params[shopParamName];
    const hasAccess = emp.shopIds
      .map((id: any) => id.toString())
      .includes(shopId);

    if (!hasAccess)
      return res.status(403).json({ error: 'No access to this shop' });

    next();
  };
};