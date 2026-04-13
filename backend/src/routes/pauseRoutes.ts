import { Router } from 'express';
import { startPause, endPause, getPausesByPlanning } from '../controllers/pauseController';
import { authenticate, hasPermission, hasShopAccess } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Start a pause for an employee
router.post(
  '/start',
  hasPermission('planning', 'edit'),
  startPause
);

// End a pause
router.patch(
  '/:pauseId/end',
  hasPermission('planning', 'edit'),
  endPause
);

// Get all pauses for a planning
router.get(
  '/planning/:planningId',
  hasPermission('planning', 'view'),
  getPausesByPlanning
);

export default router;