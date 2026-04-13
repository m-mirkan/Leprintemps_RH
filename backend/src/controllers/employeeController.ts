import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Employee from '../models/Employee';
import mongoose from 'mongoose';

// helper to normalize params
const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

export const getEmployeeById = async (req: AuthRequest, res: Response) => {
  try {
    const id = param(req.params.id); // ✅ ALWAYS string now

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }

    const employee = await Employee.findById(id)
      .populate('roleId', 'name label')
      .populate('shopIds', 'name city')
      .populate('departmentId', 'name');

    if (!employee || !employee.isActive) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    return res.json({ employee });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const getEmployeesByShopAndDepartment = async (req: AuthRequest, res: Response) => {
  try {
    const shopId = param(req.params.shopId);
    const departmentId = param(req.params.departmentId);

    if (!mongoose.Types.ObjectId.isValid(shopId) || !mongoose.Types.ObjectId.isValid(departmentId)) {
      return res.status(400).json({ error: 'Invalid shopId or departmentId' });
    }

    const employees = await Employee.find({
      shopIds: shopId,
      departmentId,
      isActive: true,
    })
      .populate('roleId', 'name label')
      .populate('shopIds', 'name city')
      .populate('departmentId', 'name')
      .sort({ fullName: 1 });

    return res.json({ count: employees.length, employees });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};