import { Router } from 'express';
import { getShops, getShopById } from '../controllers/Shopcontroller ';
import { getDepartmentsByShop, getDepartmentById } from '../controllers/Shopcontroller ';
import { authenticate, hasShopAccess } from '../middleware/auth';

// ── Shop routes ──────────────────────────────────────────
export const shopRouter = Router();
shopRouter.use(authenticate);

shopRouter.get('/', getShops);
shopRouter.get('/:shopId', hasShopAccess('shopId'), getShopById);

// ── Department routes ────────────────────────────────────
export const departmentRouter = Router();
departmentRouter.use(authenticate);

departmentRouter.get('/shop/:shopId', hasShopAccess('shopId'), getDepartmentsByShop);
departmentRouter.get('/:departmentId', getDepartmentById);