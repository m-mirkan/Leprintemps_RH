import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Pause from '../models/Pause';
import Planning from '../models/Planning';
import Employee from '../models/Employee';
import mongoose from 'mongoose';

const param = (p: string | string[] | undefined): string =>
  Array.isArray(p) ? p[0] : p || '';

// ─────────────────────────────────────────────
// START PAUSE
// POST /api/pause/start
// Body: { employeeId, planningId, shopId, departmentId }
// ─────────────────────────────────────────────
export const startPause = async (req: AuthRequest, res: Response) => {
  try {
    const { employeeId, planningId, shopId, departmentId } = req.body;

    if (!employeeId || !planningId || !shopId || !departmentId)
      return res.status(400).json({ error: 'employeeId, planningId, shopId, departmentId are required' });

    if (
      !mongoose.Types.ObjectId.isValid(employeeId) ||
      !mongoose.Types.ObjectId.isValid(planningId) ||
      !mongoose.Types.ObjectId.isValid(shopId) ||
      !mongoose.Types.ObjectId.isValid(departmentId)
    )
      return res.status(400).json({ error: 'Invalid ID(s)' });

    // Verify planning exists and is LIVE or PUBLISHED
    const planning = await Planning.findById(planningId);
    if (!planning)
      return res.status(404).json({ error: 'Planning not found' });

    if (!['PUBLISHED', 'LIVE'].includes(planning.status))
      return res.status(400).json({ error: 'Planning is not active' });

    // Verify employee is in this planning and is PRESENT
    const entry = planning.entries.find(
      (e: any) => e.employeeId.toString() === employeeId
    );
    if (!entry)
      return res.status(404).json({ error: 'Employee not found in this planning' });

    if (entry.state !== 'PRESENT')
      return res.status(400).json({ error: 'Employee must be PRESENT to take a pause' });

    // Check no active pause already exists
    const activePause = await Pause.findOne({
      employeeId,
      planningId,
      status: 'ON_PAUSE',
    });
    if (activePause)
      return res.status(409).json({ error: 'Employee already on pause' });

    // Get employee for roleId
    const emp = await Employee.findById(employeeId);
    if (!emp || !emp.isActive)
      return res.status(404).json({ error: 'Employee not found or inactive' });

    const now = new Date();
    const pause = await Pause.create({
      employeeId,
      roleId: emp.roleId,
      planningId,
      shopId,
      departmentId,
      date: now,
      startedAt: now,
      status: 'ON_PAUSE',
    });

    return res.status(201).json({ ok: true, pause });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// END PAUSE
// PATCH /api/pause/:pauseId/end
// ─────────────────────────────────────────────
export const endPause = async (req: AuthRequest, res: Response) => {
  try {
    const pauseId = param(req.params.pauseId);

    if (!mongoose.Types.ObjectId.isValid(pauseId))
      return res.status(400).json({ error: 'Invalid pauseId' });

    const pause = await Pause.findById(pauseId);
    if (!pause)
      return res.status(404).json({ error: 'Pause not found' });

    if (pause.status !== 'ON_PAUSE')
      return res.status(400).json({ error: `Pause is already ${pause.status}` });

    const now = new Date();
    const durationMinutes = Math.round(
      (now.getTime() - pause.startedAt!.getTime()) / 60000
    );

    pause.endedAt = now;
    pause.durationMinutes = durationMinutes;
    pause.status = 'DONE';
    await pause.save();

    return res.json({ ok: true, pause });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};

// ─────────────────────────────────────────────
// GET PAUSES BY PLANNING
// GET /api/pause/planning/:planningId
// Returns all pauses for a given planning (to display on screen)
// ─────────────────────────────────────────────
export const getPausesByPlanning = async (req: AuthRequest, res: Response) => {
  try {
    const planningId = param(req.params.planningId);

    if (!mongoose.Types.ObjectId.isValid(planningId))
      return res.status(400).json({ error: 'Invalid planningId' });

    const pauses = await Pause.find({ planningId })
      .populate('employeeId', 'fullName matricule')
      .populate('roleId', 'name label')
      .sort({ startedAt: -1 });

    return res.json({ count: pauses.length, pauses });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
};