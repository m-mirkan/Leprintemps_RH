import { Router } from 'express';
import {
  createPlanning,
  getPlanningByDate,
  getLivePlanning,
  updateEntryTimes,
  publishPlanning,
  updatePlanning,
  goLivePlanning,
} from '../controllers/planningController';
import { authenticate, hasPermission, hasShopAccess } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// ── Live planning (today) — must be before /:shopId/:departmentId/:date
router.get(
  '/live/:shopId/:departmentId',
  hasShopAccess('shopId'),
  hasPermission('planning', 'view'),
  getLivePlanning
);

// Get planning by date
router.get(
  '/:shopId/:departmentId/:date',
  hasShopAccess('shopId'),
  hasPermission('planning', 'view'),
  getPlanningByDate
);

// Create planning
router.post('/', hasPermission('planning', 'create'), createPlanning);

// Update planning
router.put('/', hasPermission('planning', 'edit'), updatePlanning);

// Update single entry times
router.patch('/:planningId/entry/:employeeId', hasPermission('planning', 'edit'), updateEntryTimes);

// Publish
router.patch('/:planningId/publish', hasPermission('planning', 'edit'), publishPlanning);

// Go live
router.patch('/:planningId/live', hasPermission('planning', 'edit'), goLivePlanning);

export default router;