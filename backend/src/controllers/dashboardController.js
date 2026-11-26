import mongoose from 'mongoose';
import User from '../models/User.js';
import Attendance from '../models/Attendance.js';
import Fee from '../models/Fee.js';
import WorkoutLog from '../models/WorkoutLog.js';

export async function dashboardSummary(req, res) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const weekStart = new Date(today); weekStart.setDate(weekStart.getDate() - 6);
  const onlineSince = new Date(Date.now() - 5 * 60 * 1000);
  const memberFilter = req.auth.role === 'trainer' ? { role: 'member', trainer: req.auth.sub } : { role: 'member' };
  const ids = req.auth.role === 'member' ? [new mongoose.Types.ObjectId(req.auth.sub)] : await User.find(memberFilter).distinct('_id');
  const [members, trainers, onlineUsers, presentToday, feeSummary, attendance, activity] = await Promise.all([
    User.countDocuments(memberFilter), User.countDocuments({ role: 'trainer' }), User.countDocuments({ lastSeenAt: { $gte: onlineSince }, ...(req.auth.role === 'trainer' ? { _id: { $in: ids } } : {}) }),
    Attendance.countDocuments({ member: { $in: ids }, date: { $gte: today } }),
    Fee.aggregate([{ $match: req.auth.role === 'member' ? { member: new mongoose.Types.ObjectId(req.auth.sub) } : req.auth.role === 'trainer' ? { member: { $in: ids } } : {} }, { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } }]),
    Attendance.aggregate([{ $match: { member: { $in: ids }, date: { $gte: weekStart } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    WorkoutLog.aggregate([{ $match: { member: { $in: ids }, date: { $gte: weekStart } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
  ]);
  const fees = Object.fromEntries(feeSummary.map(row => [row._id, { count: row.count, amount: row.amount }]));
  res.json({ role: req.auth.role, totalUsers: members + trainers, members, trainers, onlineUsers, presentToday, fees: { paid: fees.paid || { count: 0, amount: 0 }, unpaid: fees.unpaid || { count: 0, amount: 0 } }, activity, attendance });
}
