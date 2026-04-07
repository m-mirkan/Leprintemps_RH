import mongoose, { Document, Schema } from 'mongoose';

export interface IPause extends Document {
  employeeId: mongoose.Types.ObjectId;
  roleId: mongoose.Types.ObjectId;
  planningId: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  departmentId: mongoose.Types.ObjectId;
  date: Date;
  startedAt?: Date;
  endedAt?: Date;
  durationMinutes?: number;
  status: 'WAITING' | 'ON_PAUSE' | 'DONE';
  createdAt: Date;
  updatedAt: Date;
}

const PauseSchema = new Schema<IPause>(
  {
    employeeId:   { type: Schema.Types.ObjectId, ref: 'Employee', required: true }, // updated
    roleId:       { type: Schema.Types.ObjectId, ref: 'Role', required: true },
    planningId:   { type: Schema.Types.ObjectId, ref: 'Planning', required: true },
    shopId:       { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    date:         { type: Date, required: true },
    startedAt:    { type: Date },
    endedAt:      { type: Date },
    durationMinutes: { type: Number },
    status: {
      type: String,
      enum: ['WAITING', 'ON_PAUSE', 'DONE'],
      default: 'WAITING'
    },
  },
  { timestamps: true }
);

export default mongoose.model<IPause>('Pause', PauseSchema);