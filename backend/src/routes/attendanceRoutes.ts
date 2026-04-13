import { Router } from 'express';
import {
  markArrival,
  markDeparture,
  markAbsent,
  getAttendanceByPlanning,
} from '../controllers/attendanceController';
import { authenticate, hasPermission } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Mark employee as arrived (PRESENT or LATE auto-calculated)
router.post('/arrive', hasPermission('planning', 'edit'), markArrival);

// Mark employee as departed
router.patch('/:attendanceId/depart', hasPermission('planning', 'edit'), markDeparture);

// Mark employee as absent manually
router.patch('/absent', hasPermission('planning', 'edit'), markAbsent);

// Get all attendance for a planning
router.get('/planning/:planningId', hasPermission('planning', 'view'), getAttendanceByPlanning);

export default router;