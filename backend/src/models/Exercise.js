import mongoose from 'mongoose';
const assignmentExercise = new mongoose.Schema({
  exercise: { type: mongoose.Schema.Types.ObjectId, ref: 'Exercise', required: true },
  timePeriodDays: { type: Number, required: true, min: 1 },
  sets: { type: Number, required: true, min: 1 },
  steps: { type: Number, min: 1 },
  weightKg: { type: Number, min: 0 },
  restSeconds: { type: Number, min: 0, default: 60 },
}, { _id: false });
export const exerciseAssignmentSchema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  exercises: { type: [assignmentExercise], validate: v => v.length > 0 },
  startDate: { type: Date, default: Date.now },
}, { timestamps: true });
const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  description: { type: String, trim: true, maxlength: 800 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
export const ExerciseAssignment = mongoose.model('ExerciseAssignment', exerciseAssignmentSchema);
export default mongoose.model('Exercise', exerciseSchema);
