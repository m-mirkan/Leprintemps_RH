import mongoose, { Document, Schema } from 'mongoose';

export interface ICaisseDaily extends Document {
  caisseId: mongoose.Types.ObjectId;
  employeeId: mongoose.Types.ObjectId;
  shopId: mongoose.Types.ObjectId;
  date: Date;
  denominations: {
    d5: number; d10: number; d20: number;
    d50: number; d100: number; d200: number;
  };
  total: number;
  notes?: string;
  recordedBy: mongoose.Types.ObjectId;
  recordedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CaisseDailySchema = new Schema<ICaisseDaily>(
  {
    caisseId:    { type: Schema.Types.ObjectId, ref: 'Caisse', required: true },
    employeeId:  { type: Schema.Types.ObjectId, ref: 'Employee', required: true }, // updated
    shopId:      { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    date:        { type: Date, required: true },
    denominations: {
      d5:   { type: Number, default: 0 },
      d10:  { type: Number, default: 0 },
      d20:  { type: Number, default: 0 },
      d50:  { type: Number, default: 0 },
      d100: { type: Number, default: 0 },
      d200: { type: Number, default: 0 },
    },
    total:       { type: Number, default: 0 },
    notes:       { type: String },
    recordedBy:  { type: Schema.Types.ObjectId, ref: 'Employee', required: true }, // updated
    recordedAt:  { type: Date, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<ICaisseDaily>('CaisseDaily', CaisseDailySchema);