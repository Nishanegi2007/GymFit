import mongoose from 'mongoose';
export default mongoose.model('Notification', new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, required: true, enum: ['fee-reminder'] },
  title: { type: String, required: true },
  message: { type: String, required: true },
  fee: { type: mongoose.Schema.Types.ObjectId, ref: 'Fee' },
  readAt: Date,
}, { timestamps: true }));
