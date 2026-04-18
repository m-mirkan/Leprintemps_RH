import { Router } from 'express';
import {
  getEmployeeById,
  getEmployeesByShopAndDepartment,
  createEmployee,
  updateEmployee,
  promoteToUser,
  updateUserAccount,
  getUserAccount,
} from '../controllers/employeeController';
import { authenticate, hasPermission, hasShopAccess } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/employees/shop/:shopId/department/:departmentId
router.get(
  '/shop/:shopId/department/:departmentId',
  hasShopAccess('shopId'),
  hasPermission('employees', 'view'),
  getEmployeesByShopAndDepartment
);

// GET /api/employees/:id
router.get(
  '/:id',
  hasPermission('employees', 'view'),
  getEmployeeById
);

// POST /api/employees
router.post(
  '/',
  hasPermission('employees', 'create'),
  createEmployee
);

// PATCH /api/employees/:id
router.patch(
  '/:id',
  hasPermission('employees', 'edit'),
  updateEmployee
);
router.patch('/:id/user', hasPermission('employees', 'edit'), updateUserAccount);
// GET /api/employees/:id/user — fetch user account for an employee
router.get('/:id/user', hasPermission('employees', 'view'), getUserAccount);

// POST /api/employees/:id/promote
// Boss only — promotes employee to system user
router.post(
  '/:id/promote',
  hasPermission('employees', 'create'),
  promoteToUser
);

export default router;