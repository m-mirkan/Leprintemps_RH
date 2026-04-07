import mongoose, { Document, Schema } from 'mongoose';

export interface IEmployee extends Document {
  fullName: string;
  email?: string;           // just contact info
  phone?: string;
  address?: string;
  picture?: string;
  birthDate?: Date;
  matricule: string;
  joinDate: Date;

  roleId: mongoose.Types.ObjectId;
  shopIds: mongoose.Types.ObjectId[];
  departmentId: mongoose.Types.ObjectId;

  profile: 'STUDENT' | 'GRADUATED' | 'RECEPTIONIST';
  status: 'ACTIVE' | 'SICK' | 'HOLIDAY' | 'OUT';
  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;
}

const EmployeeSchema = new Schema<IEmployee>(
  {
    fullName:  { type: String, required: true, trim: true },
    email:     { type: String, trim: true },
    phone:     { type: String, trim: true },
    address:   { type: String, trim: true },
    picture:   { type: String },
    birthDate: { type: Date },
    matricule: { type: String, required: true, unique: true, trim: true },
    joinDate:  { type: Date, required: true },

    roleId:       { type: Schema.Types.ObjectId, ref: 'Role', required: true },
    shopIds:      [{ type: Schema.Types.ObjectId, ref: 'Shop', default: [] }],
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true },

    profile: {
      type: String,
      enum: ['STUDENT', 'GRADUATED', 'RECEPTIONIST'],
      default: 'STUDENT'
    },

    status: {
      type: String,
      enum: ['ACTIVE', 'SICK', 'HOLIDAY', 'OUT'],
      default: 'ACTIVE'
    },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IEmployee>('Employee', EmployeeSchema);