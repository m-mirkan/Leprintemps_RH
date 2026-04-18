import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Role from '../models/Role';
import mongoose from 'mongoose';

const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

// GET /api/roles/department/:departmentId
// Returns all active roles for a given department
export const getRolesByDepartment = async (req: AuthRequest, res: Response) => {
  try {
    const departmentId = param(req.params.departmentId);

    if (!mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid departmentId' });

    const roles = await Role.find({ departmentId, isActive: true }).sort({ label: 1 });

    return res.json({ count: roles.length, roles });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};