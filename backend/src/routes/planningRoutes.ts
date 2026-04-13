import { Router } from 'express';
import {
  createPlanning,
  getPlanningByDate,
  updateEntryTimes,
  publishPlanning,
 updatePlanning,
 goLivePlanning
} from '../controllers/planningController';
import { authenticate, hasPermission, hasShopAccess } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Get planning for a specific date + shop + department
router.get(
  '/:shopId/:departmentId/:date',
  hasShopAccess('shopId'),
  hasPermission('planning', 'view'),
  getPlanningByDate
);

// Create planning — auto-fetches eligible employees
router.post(
  '/',
  hasPermission('planning', 'create'),
  createPlanning
  
);
router.put('/', hasPermission('planning', 'edit'), updatePlanning);

// Update entry times for a specific employee
router.patch(
  '/:planningId/entry/:employeeId',
  hasPermission('planning', 'edit'),
  updateEntryTimes
);

// Publish planning
router.patch(
  '/:planningId/publish',
  hasPermission('planning', 'edit'),
  publishPlanning
);
//go live
router.patch('/:planningId/live', hasPermission('planning', 'edit'), goLivePlanning);

export default router;