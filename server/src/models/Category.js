import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  nameBn: { type: String, required: true, trim: true },
  type: { type: String, enum: ['quick_job', 'skill_exchange', 'service'], required: true, index: true },
  icon: { type: String, default: 'briefcase' },
  subcategories: [{ type: String, trim: true }],
  minAge: { type: Number, default: 18, min: 13 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Category', categorySchema);