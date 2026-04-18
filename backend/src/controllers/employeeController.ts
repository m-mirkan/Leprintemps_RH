import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Employee from '../models/Employee';
import User from '../models/User';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

// ─── GET by ID ────────────────────────────────────────────
export const getEmployeeById = async (req: AuthRequest, res: Response) => {
  try {
    const id = param(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ error: 'Invalid employee ID' });

    const employee = await Employee.findById(id)
      .populate('roleId', 'name label')
      .populate('shopIds', 'name city')
      .populate('departmentId', 'name');

    if (!employee || !employee.isActive)
      return res.status(404).json({ error: 'Employee not found' });

    return res.json({ employee });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─── GET by shop + department ─────────────────────────────
export const getEmployeesByShopAndDepartment = async (req: AuthRequest, res: Response) => {
  try {
    const shopId     = param(req.params.shopId);
    const departmentId = param(req.params.departmentId);

    if (!mongoose.Types.ObjectId.isValid(shopId) || !mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid shopId or departmentId' });

    const employees = await Employee.find({
      shopIds: shopId,
      departmentId,
      isActive: true,
    })
      .populate('roleId', 'name label')
      .populate('shopIds', 'name city')
      .populate('departmentId', 'name')
      .sort({ fullName: 1 });

    // For each employee check if they have a user account
    const employeeIds = employees.map(e => e._id);
    const users = await User.find({ employeeId: { $in: employeeIds } }, { employeeId: 1 });
    const userEmpIds = new Set(users.map(u => u.employeeId.toString()));

    const enriched = employees.map(e => ({
      ...e.toObject(),
      hasUserAccount: userEmpIds.has(e._id.toString()),
    }));

    return res.json({ count: enriched.length, employees: enriched });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─── CREATE employee ──────────────────────────────────────
export const createEmployee = async (req: AuthRequest, res: Response) => {
  try {
    const {
      fullName, email, phone, address, birthDate,
      matricule, joinDate, profile, status,
      roleId, shopIds, departmentId,
    } = req.body;

    if (!fullName?.trim())
      return res.status(400).json({ error: 'Full name is required' });
    if (!matricule?.trim())
      return res.status(400).json({ error: 'Matricule is required' });
    if (!joinDate)
      return res.status(400).json({ error: 'Join date is required' });
    if (!roleId || !mongoose.Types.ObjectId.isValid(roleId))
      return res.status(400).json({ error: 'Valid roleId is required' });
    if (!departmentId || !mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Valid departmentId is required' });

    const existing = await Employee.findOne({ matricule: matricule.trim() });
    if (existing)
      return res.status(409).json({ error: `Matricule "${matricule}" is already taken` });

    const employee = await Employee.create({
      fullName: fullName.trim(),
      email: email?.trim() || undefined,
      phone: phone?.trim() || undefined,
      address: address?.trim() || undefined,
      birthDate: birthDate || undefined,
      matricule: matricule.trim(),
      joinDate,
      profile: profile || 'STUDENT',
      status: status || 'ACTIVE',
      roleId,
      shopIds: shopIds || [],
      departmentId,
      isActive: true,
    });

    const populated = await Employee.findById(employee._id)
      .populate('roleId', 'name label')
      .populate('shopIds', 'name city')
      .populate('departmentId', 'name');

    return res.status(201).json({ ok: true, employee: populated });
  } catch (error: any) {
    if (error.code === 11000)
      return res.status(409).json({ error: 'Matricule already exists' });
    return res.status(500).json({ error: error.message });
  }
};

// ─── UPDATE employee ──────────────────────────────────────
export const updateEmployee = async (req: AuthRequest, res: Response) => {
  try {
    const id = param(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ error: 'Invalid employee ID' });

    const employee = await Employee.findById(id);
    if (!employee || !employee.isActive)
      return res.status(404).json({ error: 'Employee not found' });

    const allowedFields = [
      'fullName', 'email', 'phone', 'address',
      'birthDate', 'joinDate', 'profile', 'status',
    ];

    const updates: Record<string, any> = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = typeof req.body[field] === 'string'
          ? req.body[field].trim()
          : req.body[field];
      }
    }

    // If OUT → deactivate
    if (updates.status === 'OUT') {
      updates.isActive = false;
    }

    const updated = await Employee.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true }
    )
      .populate('roleId', 'name label')
      .populate('shopIds', 'name city')
      .populate('departmentId', 'name');

    return res.json({ ok: true, employee: updated });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─── PROMOTE to User ──────────────────────────────────────
export const promoteToUser = async (req: AuthRequest, res: Response) => {
  try {
    const employeeId = param(req.params.id);

    if (!mongoose.Types.ObjectId.isValid(employeeId))
      return res.status(400).json({ error: 'Invalid employee ID' });

    // Find the employee
    const employee = await Employee.findById(employeeId);
    if (!employee || !employee.isActive)
      return res.status(404).json({ error: 'Employee not found' });

    // Check if already a user
    const existing = await User.findOne({ employeeId });
    if (existing)
      return res.status(409).json({ error: 'This employee already has a user account' });

    const { email, password, shopIds, permissions } = req.body;

    // Validate
    if (!email?.trim())
      return res.status(400).json({ error: 'Email is required' });
    if (!password || password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    // Check email uniqueness
    const emailTaken = await User.findOne({ email: email.trim().toLowerCase() });
    if (emailTaken)
      return res.status(409).json({ error: `Email "${email}" is already used by another account` });

    // Validate shopIds if provided
    if (shopIds && Array.isArray(shopIds)) {
      for (const sid of shopIds) {
        if (!mongoose.Types.ObjectId.isValid(sid))
          return res.status(400).json({ error: `Invalid shopId: ${sid}` });
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Default permissions if not provided
    const defaultPerms = {
      planning:  { view: true,  create: false, edit: false, delete: false },
      employees: { view: true,  create: false, edit: false, delete: false },
      caisse:    { view: true,  create: false, edit: false, delete: false },
      shop:      { view: false, create: false, edit: false, delete: false },
    };

    // Create user account
    const user = await User.create({
      employeeId,
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      isActive: true,
      // shopIds stored on the employee, not the user
      // but we update the employee's shopIds if provided
      permissions: permissions || defaultPerms,
      refreshTokens: [],
    });

    // Update employee shopIds if new ones provided
    if (shopIds && Array.isArray(shopIds) && shopIds.length >= 0) {
      await Employee.findByIdAndUpdate(employeeId, { $set: { shopIds } });
    }

    return res.status(201).json({
      ok: true,
      message: `User account created for ${employee.fullName}`,
      userId: user._id,
      email: user.email,
    });
  } catch (error: any) {
    if (error.code === 11000)
      return res.status(409).json({ error: 'Email already exists' });
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// UPDATE USER ACCOUNT
// PATCH /api/employees/:id/user
// Body: { email?, password?, shopIds?, permissions? }
// Boss only — update login credentials and/or access rights
// ─────────────────────────────────────────────
export const updateUserAccount = async (req: AuthRequest, res: Response) => {
  try {
const employeeId = param(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(employeeId))
      return res.status(400).json({ error: 'Invalid employeeId' });

    const { email, password, shopIds, permissions } = req.body;

    const employee = await Employee.findById(employeeId);
    if (!employee)
      return res.status(404).json({ error: 'Employee not found' });

    const user = await User.findOne({ employeeId });
    if (!user)
      return res.status(404).json({ error: 'This employee does not have a user account yet. Use the promote endpoint first.' });

    // Update email
    if (email && email.trim()) {
      const emailTaken = await User.findOne({ email: email.trim(), _id: { $ne: user._id } });
      if (emailTaken)
        return res.status(409).json({ error: 'Email is already in use by another account' });
      user.email = email.trim();
    }

    // Update password
    if (password) {
      if (password.length < 6)
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      user.password = await bcrypt.hash(password, 12);
      // Invalidate all existing sessions by clearing refresh tokens
      user.refreshTokens = [];
    }

    // Update shop access — shopIds live on the Employee model, not User
    if (shopIds !== undefined && Array.isArray(shopIds)) {
      for (const sid of shopIds) {
        if (!mongoose.Types.ObjectId.isValid(sid))
          return res.status(400).json({ error: `Invalid shopId: ${sid}` });
      }
      await Employee.findByIdAndUpdate(employeeId, { $set: { shopIds } });
    }

    // Update permissions
    if (permissions) {
      user.permissions = permissions;
    }

    await user.save();

    return res.json({
      ok: true,
      message: 'User account updated successfully',
      user: {
        id: user._id,
        email: user.email,
        permissions: user.permissions,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// GET /api/employees/:id/user
export const getUserAccount = async (req: AuthRequest, res: Response) => {
  try {
    const employeeId = param(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(employeeId))
      return res.status(400).json({ error: 'Invalid employee ID' });

    const user = await User.findOne({ employeeId }, { password: 0, refreshTokens: 0 });
    if (!user)
      return res.status(404).json({ error: 'No user account found for this employee' });

    return res.json({ user });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};