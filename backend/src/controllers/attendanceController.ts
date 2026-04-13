import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Attendance from '../models/Attendance';
import Planning from '../models/Planning';
import mongoose from 'mongoose';

const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

// ─────────────────────────────────────────────
// MARK EMPLOYEE ARRIVED
// POST /api/attendance/arrive
// Body: { employeeId, planningId }
// Marks employee as PRESENT or LATE depending on arrival time vs scheduled start
// ─────────────────────────────────────────────
export const markArrival = async (req: AuthRequest, res: Response) => {
  try {
    const { employeeId, planningId } = req.body;

    if (!employeeId || !planningId)
      return res.status(400).json({ error: 'employeeId and planningId are required' });

    if (!mongoose.Types.ObjectId.isValid(employeeId) || !mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid ID(s)' });

    const planning = await Planning.findById(planningId);
    if (!planning)
      return res.status(404).json({ error: 'Planning not found' });

    if (!['PUBLISHED', 'LIVE'].includes(planning.status))
      return res.status(400).json({ error: 'Planning is not active' });

    // Find employee entry in planning
    const entryIndex = planning.entries.findIndex(
      (e: any) => e.employeeId.toString() === employeeId
    );
    if (entryIndex === -1)
      return res.status(404).json({ error: 'Employee not found in this planning' });

    const entry = planning.entries[entryIndex];

    // Block if already marked
    if (['PRESENT', 'LATE'].includes(entry.state))
      return res.status(409).json({ error: 'Employee already marked as arrived' });

    // Block sick/holiday
    if (['SICK', 'HOLIDAY', 'JUSTIFIED'].includes(entry.state))
      return res.status(400).json({ error: `Cannot mark arrival for employee with state: ${entry.state}` });

    // Check if attendance record already exists
    const existing = await Attendance.findOne({ employeeId, planningId });
    if (existing)
      return res.status(409).json({ error: 'Attendance already recorded' });

    const now = new Date();

    // Parse scheduled start time to calculate lateness
    // scheduledStart format: "HH:MM"
    const [scheduledHour, scheduledMin] = entry.startTime.split(':').map(Number);
    const scheduledStart = new Date(planning.date);
    scheduledStart.setHours(scheduledHour, scheduledMin, 0, 0);

    // Calculate late minutes (0 if on time or early)
    const lateMinutes = Math.max(
      0,
      Math.round((now.getTime() - scheduledStart.getTime()) / 60000)
    );

    const status = lateMinutes > 0 ? 'LATE' : 'PRESENT';

    // Create attendance record
    const attendance = await Attendance.create({
      employeeId,
      shopId: planning.shopId,
      departmentId: planning.departmentId,
      planningId,
      date: planning.date,
      scheduledStart: entry.startTime,
      scheduledEnd: entry.endTime,
      actualStart: now,
      lateMinutes,
      totalWorkedMinutes: 0,
      totalPauseMinutes: 0,
      status,
    });

    // Update planning entry state
    planning.entries[entryIndex].state = status;
    planning.entries[entryIndex].arrivedAt = now;
    planning.entries[entryIndex].lateMinutes = lateMinutes;
    await planning.save();

    return res.status(201).json({ ok: true, attendance, lateMinutes, status });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// MARK EMPLOYEE DEPARTED
// PATCH /api/attendance/:attendanceId/depart
// Calculates total worked minutes minus pause time
// ─────────────────────────────────────────────
export const markDeparture = async (req: AuthRequest, res: Response) => {
  try {
    const attendanceId = param(req.params.attendanceId);

    if (!mongoose.Types.ObjectId.isValid(attendanceId))
      return res.status(400).json({ error: 'Invalid attendanceId' });

    const attendance = await Attendance.findById(attendanceId);
    if (!attendance)
      return res.status(404).json({ error: 'Attendance not found' });

    if (attendance.actualEnd)
      return res.status(409).json({ error: 'Departure already recorded' });

    if (!attendance.actualStart)
      return res.status(400).json({ error: 'Employee has not arrived yet' });

    const now = new Date();

    // Calculate total worked minutes minus pause time
    const totalWorkedMinutes = Math.round(
      (now.getTime() - attendance.actualStart.getTime()) / 60000
    ) - attendance.totalPauseMinutes;

    attendance.actualEnd = now;
    attendance.totalWorkedMinutes = Math.max(0, totalWorkedMinutes);
    await attendance.save();

    // Update planning entry state to OFF (done for the day)
    const planning = await Planning.findById(attendance.planningId);
    if (planning) {
      const entryIndex = planning.entries.findIndex(
        (e: any) => e.employeeId.toString() === attendance.employeeId.toString()
      );
      if (entryIndex !== -1) {
        planning.entries[entryIndex].state = 'OFF';
        await planning.save();
      }
    }

    return res.json({ ok: true, attendance });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// MARK ABSENT — called manually or by a cron job
// PATCH /api/attendance/absent
// Body: { employeeId, planningId }
// Marks employee ABSENT if they haven't arrived after scheduled start
// ─────────────────────────────────────────────
export const markAbsent = async (req: AuthRequest, res: Response) => {
  try {
    const { employeeId, planningId } = req.body;

    if (!employeeId || !planningId)
      return res.status(400).json({ error: 'employeeId and planningId are required' });

    if (!mongoose.Types.ObjectId.isValid(employeeId) || !mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid ID(s)' });

    const planning = await Planning.findById(planningId);
    if (!planning)
      return res.status(404).json({ error: 'Planning not found' });

    const entryIndex = planning.entries.findIndex(
      (e: any) => e.employeeId.toString() === employeeId
    );
    if (entryIndex === -1)
      return res.status(404).json({ error: 'Employee not found in this planning' });

    const entry = planning.entries[entryIndex];

    // Only mark absent if still SCHEDULED
    if (entry.state !== 'SCHEDULED')
      return res.status(400).json({ error: `Cannot mark absent — current state is: ${entry.state}` });

    // Verify scheduled start has actually passed
    const [scheduledHour, scheduledMin] = entry.startTime.split(':').map(Number);
    const scheduledStart = new Date(planning.date);
    scheduledStart.setHours(scheduledHour, scheduledMin, 0, 0);

    if (new Date() < scheduledStart)
      return res.status(400).json({ error: 'Scheduled start time has not passed yet' });

    // Check no attendance record exists
    const existing = await Attendance.findOne({ employeeId, planningId });
    if (existing)
      return res.status(409).json({ error: 'Attendance already recorded' });

    // Create absent attendance record
    const attendance = await Attendance.create({
      employeeId,
      shopId: planning.shopId,
      departmentId: planning.departmentId,
      planningId,
      date: planning.date,
      scheduledStart: entry.startTime,
      scheduledEnd: entry.endTime,
      lateMinutes: 0,
      totalWorkedMinutes: 0,
      totalPauseMinutes: 0,
      status: 'ABSENT',
    });

    // Update planning entry
    planning.entries[entryIndex].state = 'ABSENT';
    await planning.save();

    return res.status(201).json({ ok: true, attendance });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// GET ATTENDANCE BY PLANNING
// GET /api/attendance/planning/:planningId
// ─────────────────────────────────────────────
export const getAttendanceByPlanning = async (req: AuthRequest, res: Response) => {
  try {
    const planningId = param(req.params.planningId);

    if (!mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid planningId' });

    const records = await Attendance.find({ planningId })
      .populate('employeeId', 'fullName matricule roleId')
      .sort({ actualStart: 1 });

    return res.json({ count: records.length, records });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};