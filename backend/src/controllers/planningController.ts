import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Planning from '../models/Planning';
import Employee from '../models/Employee';
import mongoose from 'mongoose';

const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

// Helper: calculates total hours, handles overnight shifts (e.g. 20:00 → 04:00)
const calcTotalHours = (startTime: string, endTime: string): number => {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  let totalMinutes = (eh * 60 + em) - (sh * 60 + sm);
  if (totalMinutes <= 0) totalMinutes += 24 * 60; // overnight
  return totalMinutes / 60;
};

export const createPlanning = async (req: AuthRequest, res: Response) => {
  try {
    const { date, shift, shopId, departmentId, entries } = req.body;

    if (!date || !shift || !shopId || !departmentId || !entries || !Array.isArray(entries))
      return res.status(400).json({ error: 'date, shift, shopId, departmentId, entries are required' });

    if (!mongoose.Types.ObjectId.isValid(shopId) || !mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid shopId or departmentId' });

    if (!['DAY', 'NIGHT'].includes(shift))
      return res.status(400).json({ error: 'shift must be DAY or NIGHT' });

    const planningDate = new Date(date);
    if (isNaN(planningDate.getTime()))
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });

    planningDate.setHours(0, 0, 0, 0);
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
        _id: entry.employeeId,
        shopIds: shopId,
        departmentId,
        isActive: true,
      });
      if (!emp)
        return res.status(400).json({ error: `Employee ${entry.employeeId} not found in this shop/department` });

      if (['SICK', 'HOLIDAY', 'OUT'].includes(emp.status))
        continue;

      if (!entry.startTime || !entry.endTime)
        return res.status(400).json({ error: `startTime and endTime required for ${emp.fullName}` });

      const totalHours = calcTotalHours(entry.startTime, entry.endTime);

      validatedEntries.push({
        employeeId: entry.employeeId,
        startTime: entry.startTime,
        endTime: entry.endTime,
        totalHours,
        state: 'SCHEDULED',
      });
    }

    if (validatedEntries.length === 0)
      return res.status(400).json({ error: 'No eligible employees to schedule' });

    const planning = await Planning.create({
      date: planningDate,
      shift,
      shopId,
      departmentId,
      createdBy: req.user._id,
      status: 'DRAFT',
      entries: validatedEntries,
    });

    const populated = await Planning.findById(planning._id)
      .populate('entries.employeeId', 'fullName matricule roleId status profile')
      .populate('createdBy', 'email');

    return res.status(201).json({ ok: true, planning: populated });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const getPlanningByDate = async (req: AuthRequest, res: Response) => {
  try {
    const shopId = param(req.params.shopId);
    const departmentId = param(req.params.departmentId);
    const date = param(req.params.date);

    if (!mongoose.Types.ObjectId.isValid(shopId) || !mongoose.Types.ObjectId.isValid(departmentId))
      return res.status(400).json({ error: 'Invalid shopId or departmentId' });

    const planningDate = new Date(date);
    if (isNaN(planningDate.getTime()))
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });

    planningDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(planningDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const plannings = await Planning.find({
      shopId,
      departmentId,
      date: { $gte: planningDate, $lt: nextDay },
    })
      .populate('entries.employeeId', 'fullName matricule roleId status profile')
      .populate('createdBy', 'email');

    if (!plannings || plannings.length === 0)
      return res.json({ exists: false, planning: null });

    return res.json({ exists: true, planning: plannings });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const updateEntryTimes = async (req: AuthRequest, res: Response) => {
  try {
    const planningId = param(req.params.planningId);
    const employeeId = param(req.params.employeeId);
    const { startTime, endTime } = req.body;

    if (!mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid planningId' });

    if (!startTime || !endTime)
      return res.status(400).json({ error: 'startTime and endTime are required' });

    const totalHours = calcTotalHours(startTime, endTime);

    const planning = await Planning.findById(planningId);
    if (!planning) return res.status(404).json({ error: 'Planning not found' });

    if (planning.status === 'COMPLETED')
      return res.status(400).json({ error: 'Cannot edit a completed planning' });

    const index = planning.entries.findIndex(
      (e: any) => e.employeeId.toString() === employeeId
    );
    if (index === -1)
      return res.status(404).json({ error: 'Employee not in this planning' });

    planning.entries[index].startTime = startTime;
    planning.entries[index].endTime = endTime;
    planning.entries[index].totalHours = totalHours;
    await planning.save();

    return res.json({ ok: true, entry: planning.entries[index] });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const publishPlanning = async (req: AuthRequest, res: Response) => {
  try {
    const planningId = param(req.params.planningId);

    if (!mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid planningId' });

    const planning = await Planning.findById(planningId);
    if (!planning) return res.status(404).json({ error: 'Planning not found' });

    if (planning.status !== 'DRAFT')
      return res.status(400).json({ error: `Cannot publish a planning with status: ${planning.status}` });

    planning.status = 'PUBLISHED';
    await planning.save();

    return res.json({ ok: true, planning });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

export const updatePlanning = async (req: AuthRequest, res: Response) => {
  try {
    const { shopId, departmentId, date, shift, entries } = req.body;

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
    const nextDay = new Date(planningDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const planning = await Planning.findOne({
      shopId, departmentId, shift,
      date: { $gte: planningDate, $lt: nextDay },
    });

    if (!planning)
      return res.status(404).json({ error: 'Planning not found for this date and shift' });

    if (planning.status === 'COMPLETED')
      return res.status(400).json({ error: 'Cannot edit a completed planning' });

    const validatedEntries = [];
    for (const entry of entries) {
      if (!mongoose.Types.ObjectId.isValid(entry.employeeId))
        return res.status(400).json({ error: `Invalid employeeId: ${entry.employeeId}` });

      const emp = await Employee.findOne({
        _id: entry.employeeId,
        shopIds: shopId,
        departmentId,
        isActive: true,
      });
      if (!emp)
        return res.status(400).json({ error: `Employee ${entry.employeeId} not found in this shop/department` });

      if (['SICK', 'HOLIDAY', 'OUT'].includes(emp.status))
        continue;

      if (!entry.startTime || !entry.endTime)
        return res.status(400).json({ error: `startTime and endTime required for ${emp.fullName}` });

      const totalHours = calcTotalHours(entry.startTime, entry.endTime);

      const existingEntry = planning.entries.find(
        (e: any) => e.employeeId.toString() === entry.employeeId
      );

      validatedEntries.push({
        employeeId: entry.employeeId,
        startTime: entry.startTime,
        endTime: entry.endTime,
        totalHours,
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
    await planning.save();

    const populated = await Planning.findById(planning._id)
      .populate('entries.employeeId', 'fullName matricule roleId status profile')
      .populate('createdBy', 'email');

    return res.json({ ok: true, planning: populated });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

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