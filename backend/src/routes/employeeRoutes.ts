import { Router } from 'express';
import { getEmployeeById,  getEmployeesByShopAndDepartment } from '../controllers/employeeController';
import { authenticate, hasPermission, hasShopAccess } from '../middleware/auth';

const router = Router();

router.use(authenticate);
router.get(
  '/shop/:shopId/department/:departmentId',
  hasShopAccess('shopId'),
  hasPermission('employees', 'view'),
  getEmployeesByShopAndDepartment
);
router.get('/:id', hasPermission('employees', 'view'), getEmployeeById);

export default router;