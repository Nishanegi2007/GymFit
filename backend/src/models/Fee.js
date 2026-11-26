import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription' },
  description: { type: String, required: true, trim: true, maxlength: 200 },
  amount: { type: Number, required: true, min: 0.01 },
  dueDate: { type: Date, required: true, index: true },
  status: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid', index: true },
  paidAt: Date,
  stripeSessionId: { type: String, index: true },
  reminderSentAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
schema.index({ member: 1, status: 1, dueDate: 1 });
export default mongoose.model('Fee', schema);
