import { Router } from 'express';
import { getRolesByDepartment } from '../controllers/Rolecontroller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// GET /api/roles/department/:departmentId
router.get('/department/:departmentId', getRolesByDepartment);

export default router;