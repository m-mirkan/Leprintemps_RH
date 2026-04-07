import mongoose, { Document, Schema } from 'mongoose';

export interface IShop extends Document {
  name: string;
  city: string;
  address?: string;
  phone?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ShopSchema = new Schema<IShop>(
  {
    name:     { type: String, required: true, trim: true },
    city:     { type: String, required: true, trim: true },
    address:  { type: String, trim: true },
    phone:    { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IShop>('Shop', ShopSchema);