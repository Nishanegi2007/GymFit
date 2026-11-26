import WorkoutLog from '../models/WorkoutLog.js';
import User from '../models/User.js';

export async function createWorkout(req, res) {
  const workout = await WorkoutLog.create({ ...req.body, member: req.auth.sub });
  res.status(201).json(workout);
}

export async function listWorkouts(req, res) {
  let filter = {};
  if (req.auth.role === 'member') filter.member = req.auth.sub;
  if (req.auth.role === 'trainer') {
    const assigned = await User.find({ role: 'member', trainer: req.auth.sub }).distinct('_id');
    if (req.query.memberId && !assigned.some(id => String(id) === req.query.memberId)) return res.status(403).json({ message: 'This member is not assigned to you' });
    filter.member = req.query.memberId ? req.query.memberId : { $in: assigned };
  }
  if (req.auth.role === 'admin' && req.query.memberId) filter.member = req.query.memberId;
  const logs = await WorkoutLog.find(filter).populate('member', 'name email role').sort({ date: -1 }).limit(100);
  res.json(logs);
}
