import mongoose from 'mongoose';
import User from '../models/User.js';
import Subscription from '../models/Subscription.js';

export async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  const trainers = await User.find({ role: 'trainer' }).select('_id').lean();
  await Promise.all(trainers.map(async trainer => {
    const trainerMemberCount = await User.countDocuments({ role: 'member', trainer: trainer._id });
    await User.updateOne({ _id: trainer._id }, { $set: { trainerMemberCount } });
  }));
  const activeSubscriptions = await Subscription.find({ status: 'active' }).sort({ createdAt: -1 }).select('_id member').lean();
  const seenMembers = new Set();
  const duplicateIds = [];
  for (const subscription of activeSubscriptions) {
    const memberId = String(subscription.member);
    if (seenMembers.has(memberId)) duplicateIds.push(subscription._id);
    else seenMembers.add(memberId);
  }
  if (duplicateIds.length) await Subscription.updateMany({ _id: { $in: duplicateIds } }, { $set: { status: 'cancelled' } });
  await Subscription.createIndexes();
  console.log('MongoDB connected');
}
