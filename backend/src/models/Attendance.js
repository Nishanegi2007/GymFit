import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: Date, required: true, default: Date.now },
  markedAt: { type: Date, required: true, default: Date.now },
  source: { type: String, enum: ['member', 'staff'], required: true },
}, { timestamps: true });
schema.index({ member: 1, date: 1 }, { unique: true });
export default mongoose.model('Attendance', schema);
