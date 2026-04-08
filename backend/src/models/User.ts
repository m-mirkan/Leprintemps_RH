import mongoose, { Document, Schema } from 'mongoose';

const PermissionSchema = new Schema(
  {
    view: { type: Boolean, default: false },
    create: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
  },
  { _id: false }
);

export interface IUser extends Document {
  employeeId: mongoose.Types.ObjectId;
  email: string;
  password: string;

  isActive: boolean;
  lastLogin?: Date;
  passwordChangedAt?: Date;
  failedLoginAttempts: number;
  lockedUntil?: Date;

  permissions: {
    planning: { view: boolean; create: boolean; edit: boolean; delete: boolean };
    employees: { view: boolean; create: boolean; edit: boolean; delete: boolean };
    caisse: { view: boolean; create: boolean; edit: boolean; delete: boolean };
    shop: { view: boolean; create: boolean; edit: boolean; delete: boolean };
  };

  refreshTokens: string[];

  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },

    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date },
    passwordChangedAt: { type: Date },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },

    permissions: {
      planning: { type: PermissionSchema, default: () => ({}) },
      employees: { type: PermissionSchema, default: () => ({}) },
      caisse: { type: PermissionSchema, default: () => ({}) },
      shop: { type: PermissionSchema, default: () => ({}) },
    },

    refreshTokens: { type: [String], default: [] }, // just store tokens
  },
  { timestamps: true }
);

export default mongoose.model<IUser>('User', UserSchema);