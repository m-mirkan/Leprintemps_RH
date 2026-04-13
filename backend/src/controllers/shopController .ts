import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Shop from '../models/Shop';
import Department from '../models/Department';
import mongoose from 'mongoose';

const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

// GET /api/shops — all active shops (boss sees all, others see their assigned shops)
export const getShops = async (req: AuthRequest, res: Response) => {
  try {
    const emp = req.employee;
    let shops;

    if (!emp.shopIds || emp.shopIds.length === 0) {
      // BOSS — fetch all active shops
      shops = await Shop.find({ isActive: true }).sort({ name: 1 });
    } else {
      // Regular user — fetch only their assigned shops
      shops = await Shop.find({
        _id: { $in: emp.shopIds },
        isActive: true,
      }).sort({ name: 1 });
    }

    return res.json({ count: shops.length, shops });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// GET /api/shops/:shopId — single shop by ID
export const getShopById = async (req: AuthRequest, res: Response) => {
  try {
    const shopId = param(req.params.shopId);

    if (!mongoose.Types.ObjectId.isValid(shopId))
      return res.status(400).json({ error: 'Invalid shopId' });

    const shop = await Shop.findOne({ _id: shopId, isActive: true });
    if (!shop) return res.status(404).json({ error: 'Shop not found' });

    return res.json({ shop });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// GET /api/departments/shop/:shopId — all departments for a shop
export const getDepartmentsByShop = async (req: AuthRequest, res: Response) => {
  try {
    const shopId = param(req.params.shopId);

    if (!mongoose.Types.ObjectId.isValid(shopId))
      return res.status(400).json({ error: 'Invalid shopId' });

    const departments = await Department.find({
      shopId,
      isActive: true,
    }).sort({ name: 1 });

    return res.json({ count: departments.length, departments });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// GET /api/departments/:departmentId — single department by ID
export const getDepartmentById = async (req: AuthRequest, res: Response) => {
  try {
    const departmentId = param(req.params.departmentId);

    if (!mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid departmentId' });

    const department = await Department.findOne({ _id: departmentId, isActive: true })
      .populate('shopId', 'name city');

    if (!department) return res.status(404).json({ error: 'Department not found' });

    return res.json({ department });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};