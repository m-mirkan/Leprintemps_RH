import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Planning from '../models/Planning';
import Employee from '../models/Employee';
import Attendance from '../models/Attendance';
import mongoose from 'mongoose';

const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

const parseShiftTime = (timeStr: string, baseDate: Date): Date => {
  const [h, m] = timeStr.split(':').map(Number);
  const d = new Date(baseDate);
  d.setHours(h, m, 0, 0);
  return d;
};

const getShiftWindow = (shiftStart: string, shiftEnd: string, planDate: Date) => {
  const start = parseShiftTime(shiftStart, planDate);
  let end = parseShiftTime(shiftEnd, planDate);
  if (end <= start) end.setDate(end.getDate() + 1);
  return { start, end };
};

const calcTotalHours = (startTime: string, endTime: string): number => {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  let totalMinutes = (eh * 60 + em) - (sh * 60 + sm);
  if (totalMinutes <= 0) totalMinutes += 24 * 60;
  return totalMinutes / 60;
};

const getTodayMidnight = (): Date => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// ── Deep populate helper ──────────────────────────────────────────────────────
// Populate employeeId AND the nested roleId inside each employee
// This fixes roles showing as "Unknown" in the live page
const populatePlanning = (id: mongoose.Types.ObjectId | string) =>
  Planning.findById(id)
    .populate({
      path: 'entries.employeeId',
      select: 'fullName matricule status profile picture roleId',
      populate: { path: 'roleId', select: 'name label' },
    })
    .populate('createdBy', 'email');

// ── Auto-mark ABSENT ──────────────────────────────────────────────────────────
// For a planning, mark any SCHEDULED entry as ABSENT if their shift end has passed
const autoMarkAbsent = async (planning: any, now: Date) => {
  let changed = false;
  for (let i = 0; i < planning.entries.length; i++) {
    const entry = planning.entries[i];
    if (entry.state !== 'SCHEDULED') continue;

    // Parse employee shift end time
    const [endH, endM] = entry.endTime.split(':').map(Number);
    const shiftEnd = new Date(planning.date);
    shiftEnd.setHours(endH, endM, 0, 0);
    // Handle overnight employee end time
    if (shiftEnd <= parseShiftTime(entry.startTime, planning.date)) {
      shiftEnd.setDate(shiftEnd.getDate() + 1);
    }

    if (now >= shiftEnd) {
      planning.entries[i].state = 'ABSENT';
      changed = true;

      // Also create an Attendance record if not exists
      const exists = await Attendance.findOne({
        employeeId: entry.employeeId,
        planningId: planning._id,
      });
      if (!exists) {
        await Attendance.create({
          employeeId: entry.employeeId,
          shopId: planning.shopId,
          departmentId: planning.departmentId,
          planningId: planning._id,
          date: planning.date,
          scheduledStart: entry.startTime,
          scheduledEnd: entry.endTime,
          lateMinutes: 0,
          totalWorkedMinutes: 0,
          totalPauseMinutes: 0,
          status: 'ABSENT',
        });
      }
    }
  }
  if (changed) await planning.save();
  return changed;
};

// ─────────────────────────────────────────────────────────────────────────────
// GET LIVE PLANNING
// GET /api/planning/live/:shopId/:departmentId
// ─────────────────────────────────────────────────────────────────────────────
export const getLivePlanning = async (req: AuthRequest, res: Response) => {
  try {
    const shopId       = param(req.params.shopId);
    const departmentId = param(req.params.departmentId);

    if (!mongoose.Types.ObjectId.isValid(shopId) || !mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid shopId or departmentId' });

    const now = new Date();

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const candidates = await Planning.find({
      shopId, departmentId,
      status: { $in: ['DRAFT', 'PUBLISHED', 'LIVE'] },
      date: { $gte: yesterday, $lt: tomorrow },
    });

    // Filter to active shift windows
    const activeCandidates = candidates.filter(plan => {
      const { start, end } = getShiftWindow(plan.shiftStart, plan.shiftEnd, plan.date);
      return now >= start && now < end;
    });

    // Auto-promote and auto-mark absent
    for (const plan of activeCandidates) {
      if (plan.status !== 'LIVE') {
        await Planning.findByIdAndUpdate(plan._id, { status: 'LIVE' });
      }
      await autoMarkAbsent(plan, now);
    }

    // Re-fetch with deep population (roleId inside employee)
    const result = await Promise.all(
      activeCandidates.map(p => populatePlanning(p._id))
    );

    return res.json({
      count: result.length,
      plannings: result.filter(Boolean),
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// GET PLANNING BY DATE
// ─────────────────────────────────────────────
export const getPlanningByDate = async (req: AuthRequest, res: Response) => {
  try {
    const shopId       = param(req.params.shopId);
    const departmentId = param(req.params.departmentId);
    const date         = param(req.params.date);

    if (!mongoose.Types.ObjectId.isValid(shopId) || !mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid shopId or departmentId' });

    const planningDate = new Date(date);
    if (isNaN(planningDate.getTime()))
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });

    planningDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(planningDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const plannings = await Planning.find({
      shopId, departmentId,
      date: { $gte: planningDate, $lt: nextDay },
    })
      .populate({
        path: 'entries.employeeId',
        select: 'fullName matricule status profile picture roleId',
        populate: { path: 'roleId', select: 'name label' },
      })
      .populate('createdBy', 'email');

    if (!plannings || plannings.length === 0)
      return res.json({ exists: false, planning: null });

    return res.json({ exists: true, planning: plannings });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// CREATE PLANNING
// ─────────────────────────────────────────────
export const createPlanning = async (req: AuthRequest, res: Response) => {
  try {
    const { date, shift, shopId, departmentId, shiftStart, shiftEnd, entries } = req.body;

    if (!date || !shift || !shopId || !departmentId || !shiftStart || !shiftEnd || !entries || !Array.isArray(entries))
      return res.status(400).json({ error: 'date, shift, shopId, departmentId, shiftStart, shiftEnd, entries are required' });

    if (!mongoose.Types.ObjectId.isValid(shopId) || !mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid shopId or departmentId' });

    if (!['DAY', 'NIGHT'].includes(shift))
      return res.status(400).json({ error: 'shift must be DAY or NIGHT' });

    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(shiftStart) || !timeRegex.test(shiftEnd))
      return res.status(400).json({ error: 'shiftStart and shiftEnd must be in HH:MM format' });

    const planningDate = new Date(date);
    if (isNaN(planningDate.getTime()))
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });

    planningDate.setHours(0, 0, 0, 0);

    const today = getTodayMidnight();
    if (planningDate < today)
      return res.status(400).json({ error: 'Cannot create a planning for a past date' });

    const nextDay = new Date(planningDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const existing = await Planning.findOne({
      shopId, departmentId, shift,
      date: { $gte: planningDate, $lt: nextDay },
    });
    if (existing)
      return res.status(409).json({ error: 'Planning already exists for this date and shift', planningId: existing._id });

    const validatedEntries = [];
    for (const entry of entries) {
      if (!mongoose.Types.ObjectId.isValid(entry.employeeId))
        return res.status(400).json({ error: `Invalid employeeId: ${entry.employeeId}` });

      const emp = await Employee.findOne({
        _id: entry.employeeId, shopIds: shopId, departmentId, isActive: true,
      });
      if (!emp)
        return res.status(400).json({ error: `Employee ${entry.employeeId} not found in this shop/department` });

      if (['SICK', 'HOLIDAY', 'OUT'].includes(emp.status)) continue;

      if (!entry.startTime || !entry.endTime)
        return res.status(400).json({ error: `startTime and endTime required for ${emp.fullName}` });

      validatedEntries.push({
        employeeId: entry.employeeId,
        startTime: entry.startTime,
        endTime: entry.endTime,
        totalHours: calcTotalHours(entry.startTime, entry.endTime),
        state: 'SCHEDULED',
      });
    }

    if (validatedEntries.length === 0)
      return res.status(400).json({ error: 'No eligible employees to schedule' });

    const planning = await Planning.create({
      date: planningDate, shift, shopId, departmentId,
      shiftStart, shiftEnd,
      createdBy: req.user._id, status: 'DRAFT', entries: validatedEntries,
    });

    return res.status(201).json({ ok: true, planning: await populatePlanning(planning._id) });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// UPDATE PLANNING
// ─────────────────────────────────────────────
export const updatePlanning = async (req: AuthRequest, res: Response) => {
  try {
    const { shopId, departmentId, date, shift, shiftStart, shiftEnd, entries } = req.body;

    if (!shopId || !departmentId || !date || !shift || !entries || !Array.isArray(entries))
      return res.status(400).json({ error: 'shopId, departmentId, date, shift, entries are required' });

    if (!mongoose.Types.ObjectId.isValid(shopId) || !mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid shopId or departmentId' });

    if (!['DAY', 'NIGHT'].includes(shift))
      return res.status(400).json({ error: 'shift must be DAY or NIGHT' });

    const planningDate = new Date(date);
    if (isNaN(planningDate.getTime()))
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });

    planningDate.setHours(0, 0, 0, 0);

    const today = getTodayMidnight();
    if (planningDate < today)
      return res.status(400).json({ error: 'Cannot edit a planning for a past date' });

    const nextDay = new Date(planningDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const planning = await Planning.findOne({
      shopId, departmentId, shift,
      date: { $gte: planningDate, $lt: nextDay },
    });

    if (!planning)
      return res.status(404).json({ error: 'Planning not found for this date and shift' });

    if (['LIVE', 'COMPLETED'].includes(planning.status))
      return res.status(400).json({ error: `Cannot edit a planning with status: ${planning.status}` });

    const validatedEntries = [];
    for (const entry of entries) {
      if (!mongoose.Types.ObjectId.isValid(entry.employeeId))
        return res.status(400).json({ error: `Invalid employeeId: ${entry.employeeId}` });

      const emp = await Employee.findOne({
        _id: entry.employeeId, shopIds: shopId, departmentId, isActive: true,
      });
      if (!emp)
        return res.status(400).json({ error: `Employee ${entry.employeeId} not found in this shop/department` });

      if (['SICK', 'HOLIDAY', 'OUT'].includes(emp.status)) continue;

      if (!entry.startTime || !entry.endTime)
        return res.status(400).json({ error: `startTime and endTime required for ${emp.fullName}` });

      const existingEntry = planning.entries.find(
        (e: any) => e.employeeId.toString() === entry.employeeId
      );

      validatedEntries.push({
        employeeId: entry.employeeId,
        startTime: entry.startTime,
        endTime: entry.endTime,
        totalHours: calcTotalHours(entry.startTime, entry.endTime),
        state: existingEntry ? existingEntry.state : 'SCHEDULED',
        arrivedAt: existingEntry?.arrivedAt,
        lateMinutes: existingEntry?.lateMinutes || 0,
        excuseNote: existingEntry?.excuseNote,
        excusedBy: existingEntry?.excusedBy,
        excusedAt: existingEntry?.excusedAt,
      });
    }

    if (validatedEntries.length === 0)
      return res.status(400).json({ error: 'No eligible employees to schedule' });

    planning.entries = validatedEntries;
    if (shiftStart) planning.shiftStart = shiftStart;
    if (shiftEnd)   planning.shiftEnd   = shiftEnd;
    await planning.save();

    return res.json({ ok: true, planning: await populatePlanning(planning._id) });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// UPDATE ENTRY TIMES
// ─────────────────────────────────────────────
export const updateEntryTimes = async (req: AuthRequest, res: Response) => {
  try {
    const planningId = param(req.params.planningId);
    const employeeId = param(req.params.employeeId);
    const { startTime, endTime } = req.body;

    if (!mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid planningId' });

    if (!startTime || !endTime)
      return res.status(400).json({ error: 'startTime and endTime are required' });

    const planning = await Planning.findById(planningId);
    if (!planning) return res.status(404).json({ error: 'Planning not found' });

    if (['LIVE', 'COMPLETED'].includes(planning.status))
      return res.status(400).json({ error: 'Cannot edit a live or completed planning' });

    const index = planning.entries.findIndex((e: any) => e.employeeId.toString() === employeeId);
    if (index === -1) return res.status(404).json({ error: 'Employee not in this planning' });

    planning.entries[index].startTime  = startTime;
    planning.entries[index].endTime    = endTime;
    planning.entries[index].totalHours = calcTotalHours(startTime, endTime);
    await planning.save();

    return res.json({ ok: true, entry: planning.entries[index] });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// PUBLISH PLANNING
// ─────────────────────────────────────────────
export const publishPlanning = async (req: AuthRequest, res: Response) => {
  try {
    const planningId = param(req.params.planningId);
    if (!mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid planningId' });

    const planning = await Planning.findById(planningId);
    if (!planning) return res.status(404).json({ error: 'Planning not found' });
    if (planning.status !== 'DRAFT')
      return res.status(400).json({ error: `Cannot publish from status: ${planning.status}` });

    planning.status = 'PUBLISHED';
    await planning.save();
    return res.json({ ok: true, planning });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// GO LIVE (manual override)
// ─────────────────────────────────────────────
export const goLivePlanning = async (req: AuthRequest, res: Response) => {
  try {
    const planningId = param(req.params.planningId);
    if (!mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid planningId' });

    const planning = await Planning.findById(planningId);
    if (!planning) return res.status(404).json({ error: 'Planning not found' });
    if (planning.status !== 'PUBLISHED')
      return res.status(400).json({ error: `Cannot go live from status: ${planning.status}` });

    planning.status = 'LIVE';
    await planning.save();
    return res.json({ ok: true, planning });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};