import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
  startDate: { type: Date, required: true, default: Date.now },
  expiryDate: { type: Date, required: true },
  status: { type: String, enum: ['active', 'expired', 'cancelled'], default: 'active' },
  amountPaid: { type: Number, required: true, min: 0 },
}, { timestamps: true, autoIndex: false });
schema.index({ status: 1, expiryDate: 1 });
schema.index({ member: 1 }, { unique: true, partialFilterExpression: { status: 'active' }, name: 'one_active_subscription_per_member' });
export default mongoose.model('Subscription', schema);
