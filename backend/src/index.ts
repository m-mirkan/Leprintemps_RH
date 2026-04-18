import dotenv from 'dotenv';
import path from 'path';
import { startPlanningCron } from './utils/planningCron';
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import app from './app';
import mongoose from 'mongoose';

const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('❌ FATAL: MONGO_URI is not defined in .env');
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    startPlanningCron();
    app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });