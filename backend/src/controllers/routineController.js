import Routine from '../models/Routine.js';
import User from '../models/User.js';

export async function assignRoutine(req, res) {
  const member = await User.findOne({ _id: req.body.memberId, role: 'member' });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  if (req.auth.role === 'trainer' && String(member.trainer) !== req.auth.sub) return res.status(403).json({ message: 'This member is not assigned to you' });
  const trainer = req.auth.role === 'trainer' ? req.auth.sub : (req.body.trainerId || member.trainer || req.auth.sub);
  if (req.auth.role === 'admin' && req.body.trainerId && !(await User.exists({ _id: req.body.trainerId, role: 'trainer' }))) return res.status(404).json({ message: 'Trainer not found' });
  res.status(201).json(await Routine.create({ ...req.body, member: member.id, trainer }));
}

export async function listRoutines(req, res) {
  const filter = req.auth.role === 'member' ? { member: req.auth.sub } : req.auth.role === 'trainer' ? { trainer: req.auth.sub } : {};
  res.json(await Routine.find(filter).populate('member trainer', 'name email').sort({ createdAt: -1 }));
}
