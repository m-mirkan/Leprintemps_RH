import mongoose, { Document, Schema } from 'mongoose';

export interface IRole extends Document {
  name: string;
  label: string;
  departmentId: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RoleSchema = new Schema<IRole>(
  {
    name:         { type: String, required: true, trim: true, uppercase: true },
    label:        { type: String, required: true, trim: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    isActive:     { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IRole>('Role', RoleSchema);