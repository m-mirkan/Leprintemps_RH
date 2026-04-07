import mongoose, { Document, Schema } from 'mongoose';

const EntrySchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true }, // updated
    startTime:  { type: String, required: true },
    endTime:    { type: String, required: true },
    totalHours: { type: Number },
    state: {
      type: String,
      enum: ['SCHEDULED','PRESENT','LATE','ABSENT','EXCUSED','SICK','HOLIDAY','OFF'], // normalized
      default: 'SCHEDULED'
    },
    arrivedAt:  { type: Date },
    lateMinutes:{ type: Number, default: 0 },
    excuseNote: { type: String },
    excusedBy:  { type: Schema.Types.ObjectId, ref: 'Employee' }, // updated
    excusedAt:  { type: Date },
  },
  { _id: false }
);

export interface IPlanning extends Document {
  date: Date;
  shift: 'DAY' | 'NIGHT';
  shopId: mongoose.Types.ObjectId;
  departmentId: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId; // user who created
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
    createdBy:    { type: Schema.Types.ObjectId, ref: 'User', required: true }, // keeps as user
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'LIVE', 'COMPLETED'],
      default: 'DRAFT'
    },
    entries: [EntrySchema],
  },
  { timestamps: true }
);

export default mongoose.model<IPlanning>('Planning', PlanningSchema);