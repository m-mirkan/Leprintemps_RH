import mongoose, { Document, Schema } from 'mongoose';

const EntrySchema = new Schema(
  {
    employeeId:  { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    startTime:   { type: String, required: true },
    endTime:     { type: String, required: true },
    totalHours:  { type: Number },
    state: {
      type: String,
      enum: ['SCHEDULED','PRESENT','LATE','ABSENT','EXCUSED','SICK','HOLIDAY','OFF'],
      default: 'SCHEDULED',
    },
    arrivedAt:   { type: Date },
    lateMinutes: { type: Number, default: 0 },
    excuseNote:  { type: String },
    excusedBy:   { type: Schema.Types.ObjectId, ref: 'Employee' },
    excusedAt:   { type: Date },
  },
  { _id: false }
);

export interface IPlanning extends Document {
  date: Date;
  shift: 'DAY' | 'NIGHT';
  shopId: mongoose.Types.ObjectId;
  departmentId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;

  // ── Shift window ──────────────────────────────────────────
  // The overall start/end time for this shift (e.g. DAY: "08:00"/"20:00", NIGHT: "20:00"/"06:00")
  // Used to determine when the planning goes LIVE and when it ends.
  // Individual employee times can differ, but the shift window controls live status.
  shiftStart: string; // "HH:MM" — when the shift opens (planning goes LIVE)
  shiftEnd:   string; // "HH:MM" — when the shift closes (planning no longer live)

  status: 'DRAFT' | 'PUBLISHED' | 'LIVE' | 'COMPLETED';
  entries: any[];
  createdAt: Date;
  updatedAt: Date;
}

const PlanningSchema = new Schema<IPlanning>(
  {
    date:         { type: Date, required: true },
    shift:        { type: String, enum: ['DAY', 'NIGHT'], required: true },
    shopId:       { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    createdBy:    { type: Schema.Types.ObjectId, ref: 'User', required: true },

    shiftStart: { type: String, required: true }, // e.g. "08:00"
    shiftEnd:   { type: String, required: true }, // e.g. "20:00" (or "06:00" for night crossing midnight)

    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'LIVE', 'COMPLETED'],
      default: 'DRAFT',
    },
    entries: [EntrySchema],
  },
  { timestamps: true }
);

export default mongoose.model<IPlanning>('Planning', PlanningSchema);