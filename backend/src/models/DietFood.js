import mongoose from 'mongoose';
const foodItem = new mongoose.Schema({ food: { type: mongoose.Schema.Types.ObjectId, ref: 'DietFood', required: true }, checked: { type: Boolean, default: false } }, { _id: false });
const meal = new mongoose.Schema({ label: { type: String, required: true, trim: true }, foods: [foodItem] }, { _id: false });
export const DietSheet = mongoose.model('DietSheet', new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  timePeriodDays: { type: Number, required: true, min: 1 },
  meals: { type: [meal], validate: v => v.length > 0 },
  startDate: { type: Date, default: Date.now },
}, { timestamps: true }));
export default mongoose.model('DietFood', new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  calories: { type: Number, min: 0 },
  proteinGrams: { type: Number, min: 0 },
  notes: { type: String, trim: true, maxlength: 500 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true }));
