import mongoose, { Document, Schema } from 'mongoose';

export interface IAttendance extends Document {
  employeeId: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  departmentId: mongoose.Types.ObjectId;
  planningId: mongoose.Types.ObjectId;
  date: Date;
  scheduledStart: string;
  scheduledEnd: string;
  actualStart?: Date;
  actualEnd?: Date;
  lateMinutes: number;
  totalWorkedMinutes: number;
  totalPauseMinutes: number;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'JUSTIFIED' | 'SICK' | 'HOLIDAY' | 'OFF';
  justificationNote?: string;
  justifiedBy?: mongoose.Types.ObjectId;
  justifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    employeeId:   { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    shopId:       { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    planningId:   { type: Schema.Types.ObjectId, ref: 'Planning', required: true },
    date:         { type: Date, required: true },

    scheduledStart: { type: String, required: true },
    scheduledEnd:   { type: String, required: true },

    actualStart: { type: Date },
    actualEnd:   { type: Date },

    lateMinutes:         { type: Number, default: 0 },
    totalWorkedMinutes:  { type: Number, default: 0 },
    totalPauseMinutes:   { type: Number, default: 0 },

    status: {
      type: String,
      enum: ['PRESENT','LATE','ABSENT','JUSTIFIED','SICK','HOLIDAY','OFF'],
      required: true
    },

    justificationNote: { type: String },
    justifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    justifiedAt:       { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model<IAttendance>('Attendance', AttendanceSchema);