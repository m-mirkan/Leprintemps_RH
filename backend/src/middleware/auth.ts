import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';

export interface AuthRequest extends Request {
  user?: any;
  employee?: any;
}

// -----------------------------
// AUTHENTICATE
// Verifies the Bearer JWT and attaches req.user.
// Does NOT fetch the Employee here — only fetch it when actually needed
// (e.g. in getMe, or routes that need employee data).
// This avoids an extra DB call on every single protected request.
// -----------------------------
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

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// -----------------------------
// HAS PERMISSION
// Usage: router.get('/something', authenticate, hasPermission('planning', 'view'), handler)
// -----------------------------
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

// -----------------------------
// HAS SHOP ACCESS
// Employees with empty shopIds have access to all shops (GENERAL_BOSS).
// Usage: router.get('/shop/:shopId/data', authenticate, hasShopAccess('shopId'), handler)
// The param name must match the route parameter.
// -----------------------------
export const hasShopAccess = (shopParamName: string = 'shopId') => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const employee = req.employee;
    if (!employee) return res.status(401).json({ error: 'Not authenticated' });

    // Empty shopIds = GENERAL_BOSS = access all shops
    if (!employee.shopIds || employee.shopIds.length === 0) return next();

    const shopId = req.params[shopParamName];
    const hasAccess = employee.shopIds
      .map((id: any) => id.toString())
      .includes(shopId);

    if (!hasAccess)
      return res.status(403).json({ error: 'No access to this shop' });

    next();
  };
};