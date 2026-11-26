import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: Date, required: true, default: Date.now },
  activity: { type: String, required: true, trim: true, maxlength: 120 },
  durationMinutes: { type: Number, required: true, min: 1 },
  notes: { type: String, trim: true, maxlength: 1000 },
  weightKg: { type: Number, min: 1, max: 500 },
  bodyMeasurements: {
    chestCm: { type: Number, min: 1, max: 300 }, waistCm: { type: Number, min: 1, max: 300 }, hipsCm: { type: Number, min: 1, max: 300 },
  },
}, { timestamps: true });
schema.index({ member: 1, date: -1 });
export default mongoose.model('WorkoutLog', schema);
