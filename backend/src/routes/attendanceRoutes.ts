import { Router } from 'express';
import {
  markArrival,
  markDeparture,
  getAttendanceByPlanning,
} from '../controllers/attendanceController';
import { authenticate, hasPermission } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Mark arrival — PRESENT if within 10min grace, LATE if after, BLOCKED if after shift end
router.post('/arrive', hasPermission('planning', 'edit'), markArrival);

// Mark departure
router.patch('/:attendanceId/depart', hasPermission('planning', 'edit'), markDeparture);

// Get all attendance for a planning
router.get('/planning/:planningId', hasPermission('planning', 'view'), getAttendanceByPlanning);

export default router;