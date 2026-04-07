import mongoose, { Document, Schema } from 'mongoose';

export interface IAuditLog extends Document {
  userId: mongoose.Types.ObjectId;
  userFullName: string;
  userRole: string;
  shopId?: mongoose.Types.ObjectId;
  action: string;
  targetId?: mongoose.Types.ObjectId;
  targetType?: string;
  before?: object;
  after?: object;
  ipAddress?: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    userId:       { type: Schema.Types.ObjectId, ref: 'User', required: true },
    userFullName: { type: String, required: true },
    userRole:     { type: String, required: true },
    shopId:       { type: Schema.Types.ObjectId, ref: 'Shop' },
    action:       { type: String, required: true },
    targetId:     { type: Schema.Types.ObjectId },
    targetType:   { type: String },
    before:       { type: Schema.Types.Mixed },
    after:        { type: Schema.Types.Mixed },
    ipAddress:    { type: String },
  },
  {
    timestamps: { createdAt: true, updatedAt: false } // AuditLogs are NEVER updated
  }
);

export default mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);