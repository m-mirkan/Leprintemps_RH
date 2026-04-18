import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Attendance from '../models/Attendance';
import Planning from '../models/Planning';
import mongoose from 'mongoose';

const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

const LATE_GRACE_MINUTES = 10;

// ─────────────────────────────────────────────
// MARK ARRIVAL
// POST /api/attendance/arrive
//
// Rules:
//  - now <= scheduledStart + 10min            → PRESENT
//  - scheduledStart + 10min < now < scheduledEnd → LATE (lateMinutes = now - scheduledStart)
//  - now >= scheduledEnd                      → BLOCKED (shift over, employee is absent)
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

    // Accept DRAFT, PUBLISHED, and LIVE
    if (!['DRAFT', 'PUBLISHED', 'LIVE'].includes(planning.status))
      return res.status(400).json({ error: 'Planning is not active' });

    const entryIndex = planning.entries.findIndex(
      (e: any) => e.employeeId.toString() === employeeId
    );
    if (entryIndex === -1)
      return res.status(404).json({ error: 'Employee not found in this planning' });

    const entry = planning.entries[entryIndex];

    if (['PRESENT', 'LATE'].includes(entry.state))
      return res.status(409).json({ error: 'Employee already marked as arrived' });

    if (entry.state === 'OFF')
      return res.status(400).json({ error: 'Employee has already departed' });

    if (['SICK', 'HOLIDAY', 'EXCUSED'].includes(entry.state))
      return res.status(400).json({ error: `Cannot mark arrival — employee state is: ${entry.state}` });

    const existing = await Attendance.findOne({ employeeId, planningId });
    if (existing)
      return res.status(409).json({ error: 'Attendance already recorded' });

    const now = new Date();

    // Scheduled start
    const [startH, startM] = entry.startTime.split(':').map(Number);
    const scheduledStart = new Date(planning.date);
    scheduledStart.setHours(startH, startM, 0, 0);

    // Scheduled end — handle overnight shift
    const [endH, endM] = entry.endTime.split(':').map(Number);
    const scheduledEnd = new Date(planning.date);
    scheduledEnd.setHours(endH, endM, 0, 0);
    if (scheduledEnd <= scheduledStart) {
      scheduledEnd.setDate(scheduledEnd.getDate() + 1);
    }

    // BLOCKED: shift is over
    if (now >= scheduledEnd) {
      return res.status(400).json({
        error: `Shift ended at ${entry.endTime} — too late to mark arrival.`,
        shiftEnded: true,
      });
    }

    // Calculate PRESENT or LATE
    const minutesSinceStart = Math.round(
      (now.getTime() - scheduledStart.getTime()) / 60000
    );
    const lateMinutes = minutesSinceStart > LATE_GRACE_MINUTES ? minutesSinceStart : 0;
    const status: 'PRESENT' | 'LATE' = lateMinutes > 0 ? 'LATE' : 'PRESENT';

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
// MARK DEPARTURE
// PATCH /api/attendance/:attendanceId/depart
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
    const totalWorkedMinutes = Math.max(
      0,
      Math.round((now.getTime() - attendance.actualStart.getTime()) / 60000)
        - attendance.totalPauseMinutes
    );

    attendance.actualEnd = now;
    attendance.totalWorkedMinutes = totalWorkedMinutes;
    await attendance.save();

    const planning = await Planning.findById(attendance.planningId);
    if (planning) {
      const idx = planning.entries.findIndex(
        (e: any) => e.employeeId.toString() === attendance.employeeId.toString()
      );
      if (idx !== -1) {
        planning.entries[idx].state = 'OFF';
        await planning.save();
      }
    }

    return res.json({ ok: true, attendance });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// GET ATTENDANCE BY PLANNING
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