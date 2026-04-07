import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import './models/Shop';
import './models/Department';
import './models/Role';
import './models/User';
import './models/Planning';
import './models/Pause';
import './models/Attendance';
import './models/Caisse';
import './models/CaisseDaily';
import './models/AuditLog';
import './models/Employee';
import authRoutes from './routes/authRoutes';
import dotenv from 'dotenv';

dotenv.config();
const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
//Routes
app.use('/api/auth', authRoutes);
// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default app;