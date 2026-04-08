import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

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

const app = express();



// These must come BEFORE routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
// Log every request
app.use((req, _res, next) => {
  console.log(`→ ${req.method} ${req.path}`, req.body);
  next();
});

app.use('/api/auth', authRoutes);

app.post('/api/health', (_req, res) => {
    res.json({ status: 'ok', body: _req.body });

});

export default app;