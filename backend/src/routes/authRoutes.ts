import { Router } from 'express';
import { login, logout, refresh, getMe } from '../controllers/authController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/login', login);
router.post('/refresh', refresh);           // no authenticate — uses the HttpOnly cookie
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);

export default router;