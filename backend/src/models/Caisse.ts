import mongoose, { Document, Schema } from 'mongoose';

export interface ICaisse extends Document {
  number: string;
  shopId: mongoose.Types.ObjectId;
  status: 'FREE' | 'TAKEN';
  assignedTo?: mongoose.Types.ObjectId; // Employee reference
  assignedAt?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CaisseSchema = new Schema<ICaisse>(
  {
    number:     { type: String, required: true, trim: true },
    shopId:     { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    status:     { type: String, enum: ['FREE', 'TAKEN'], default: 'FREE' },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'Employee' }, // updated ref
    assignedAt: { type: Date },
    isActive:   { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<ICaisse>('Caisse', CaisseSchema);