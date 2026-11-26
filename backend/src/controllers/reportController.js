import mongoose from 'mongoose';
import Subscription from '../models/Subscription.js';
import WorkoutLog from '../models/WorkoutLog.js';
import User from '../models/User.js';

export async function progressReport(req, res) {
  const memberId = req.params.memberId;
  if (!mongoose.isValidObjectId(memberId)) return res.status(400).json({ message: 'Invalid member id' });
  const isSelf = req.auth.sub === memberId;
  if (!isSelf && !['trainer', 'admin'].includes(req.auth.role)) return res.status(403).json({ message: 'You cannot view this member report' });
  if (!isSelf && req.auth.role === 'trainer' && !(await User.exists({ _id: memberId, role: 'member', trainer: req.auth.sub }))) return res.status(403).json({ message: 'This member is not assigned to you' });
  const report = await WorkoutLog.aggregate([
    { $match: { member: new mongoose.Types.ObjectId(memberId) } },
    { $sort: { date: 1 } },
    { $group: { _id: '$member', workoutCount: { $sum: 1 }, totalMinutes: { $sum: '$durationMinutes' }, firstLog: { $first: '$$ROOT' }, latestLog: { $last: '$$ROOT' }, averageWeightKg: { $avg: '$weightKg' } } },
    { $project: { member: '$_id', workoutCount: 1, totalMinutes: 1, averageWeightKg: 1, first: { date: '$firstLog.date', weightKg: '$firstLog.weightKg' }, latest: { date: '$latestLog.date', weightKg: '$latestLog.weightKg', activity: '$latestLog.activity' }, weightChangeKg: { $subtract: ['$latestLog.weightKg', '$firstLog.weightKg'] } } },
  ]);
  res.json(report[0] || { member: memberId, workoutCount: 0, totalMinutes: 0, message: 'No workout logs yet' });
}

export async function revenueByPlan(req, res) {
  const rows = await Subscription.aggregate([
    { $match: { status: { $ne: 'cancelled' } } },
    { $group: { _id: '$plan', subscriptionCount: { $sum: 1 }, revenue: { $sum: '$amountPaid' } } },
    { $lookup: { from: 'plans', localField: '_id', foreignField: '_id', as: 'plan' } },
    { $unwind: { path: '$plan', preserveNullAndEmptyArrays: true } },
    { $project: { planId: '$_id', planName: '$plan.name', subscriptionCount: 1, revenue: 1 } },
    { $sort: { revenue: -1 } },
  ]);
  res.json(rows);
}
