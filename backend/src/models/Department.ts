import mongoose, { Document, Schema } from 'mongoose';

export interface IDepartment extends Document {
  name: string;
  shopId: mongoose.Types.ObjectId;
  pauseEnabled: boolean;
  pauseFrozenBy?: mongoose.Types.ObjectId;
  pauseFrozenAt?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DepartmentSchema = new Schema<IDepartment>(
  {
    name:           { type: String, required: true, trim: true },
    shopId:         { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    pauseEnabled:   { type: Boolean, default: true },
    pauseFrozenBy:  { type: Schema.Types.ObjectId, ref: 'Employee' }, // updated
    pauseFrozenAt:  { type: Date },
    isActive:       { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IDepartment>('Department', DepartmentSchema);