import Attendance from '../models/Attendance.js';
import User from '../models/User.js';

const dayBounds = date => { const start = new Date(date); start.setHours(0, 0, 0, 0); const end = new Date(start); end.setDate(end.getDate() + 1); return { $gte: start, $lt: end }; };
export async function markAttendance(req, res) {
  const memberId = req.auth.role === 'member' ? req.auth.sub : req.body.memberId;
  const member = await User.findOne({ _id: memberId, role: 'member' });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  if (req.auth.role === 'trainer' && String(member.trainer) !== req.auth.sub) return res.status(403).json({ message: 'This member is not assigned to you' });
  const now = new Date();
  if (req.auth.role === 'member') {
    const [hours, minutes] = (process.env.GYM_ATTENDANCE_DEADLINE || '09:00').split(':').map(Number);
    if (now.getHours() > hours || (now.getHours() === hours && now.getMinutes() >= minutes)) return res.status(403).json({ message: 'Daily attendance can only be marked before the cutoff time' });
  }
  const date = new Date(now); date.setHours(0, 0, 0, 0);
  const record = await Attendance.create({ member: member.id, date, markedAt: now, source: req.auth.role === 'member' ? 'member' : 'staff' });
  res.status(201).json(record);
}
export async function listAttendance(req, res) {
  const date = req.query.date ? new Date(req.query.date) : new Date();
  if (Number.isNaN(date.getTime())) return res.status(400).json({ message: 'Invalid date' });
  const filter = { date: dayBounds(date) };
  if (req.auth.role === 'member') filter.member = req.auth.sub;
  else if (req.auth.role === 'trainer') filter.member = { $in: await User.find({ role: 'member', trainer: req.auth.sub }).distinct('_id') };
  if (req.query.memberId && req.auth.role === 'admin') filter.member = req.query.memberId;
  const rows = await Attendance.find(filter).populate('member', 'name email profileImage trainer').sort({ markedAt: -1 });
  res.json(rows);
}
export async function attendanceHistory(req, res) {
  const memberId = req.auth.role === 'member' ? req.auth.sub : req.params.memberId;
  const member = await User.findOne({ _id: memberId, role: 'member' });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  if (req.auth.role === 'trainer' && String(member.trainer) !== req.auth.sub) return res.status(403).json({ message: 'This member is not assigned to you' });
  res.json(await Attendance.find({ member: member.id }).sort({ date: -1 }).limit(180));
}
