import mongoose from 'mongoose';

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  sets: { type: Number, required: true, min: 1 },
  reps: { type: Number, required: true, min: 1 },
  notes: { type: String, trim: true, maxlength: 300 },
}, { _id: false });
const schema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  exercises: { type: [exerciseSchema], validate: v => v.length > 0 },
  notes: { type: String, trim: true, maxlength: 1000 },
}, { timestamps: true });
export default mongoose.model('Routine', schema);
