import Exercise, { ExerciseAssignment } from '../models/Exercise.js';
import User from '../models/User.js';
const isStaff = req => ['admin', 'trainer'].includes(req.auth.role);
async function canManageMember(req, memberId) {
  const member = await User.findOne({ _id: memberId, role: 'member' });
  return member && (req.auth.role === 'admin' || String(member.trainer) === req.auth.sub);
}
export async function listExercises(req, res) { res.json(await Exercise.find().populate('createdBy', 'name role').sort({ name: 1 })); }
export async function createExercise(req, res) { res.status(201).json(await Exercise.create({ ...req.body, createdBy: req.auth.sub })); }
export async function deleteExercise(req, res) { const e = await Exercise.findByIdAndDelete(req.params.id); if (!e) return res.status(404).json({ message: 'Exercise not found' }); res.status(204).end(); }
export async function assignExercise(req, res) {
  if (!(await canManageMember(req, req.body.memberId))) return res.status(404).json({ message: 'Assigned member not found or unavailable' });
  res.status(201).json(await ExerciseAssignment.create({ member: req.body.memberId, assignedBy: req.auth.sub, exercises: req.body.exercises, startDate: req.body.startDate }));
}
export async function updateExerciseAssignment(req, res) {
  const assignment = await ExerciseAssignment.findById(req.params.id);
  if (!assignment) return res.status(404).json({ message: 'Exercise assignment not found' });
  if (req.auth.role === 'trainer' && !(await canManageMember(req, assignment.member))) return res.status(403).json({ message: 'This member is not assigned to you' });
  if (req.body.exercises) assignment.exercises = req.body.exercises;
  if (req.body.startDate) assignment.startDate = req.body.startDate;
  await assignment.save();
  res.json(await assignment.populate('member assignedBy', 'name email role').then(a=>a.populate('exercises.exercise')));
}
export async function listExerciseAssignments(req, res) {
  let filter = req.auth.role === 'member' ? { member: req.auth.sub } : {};
  if (req.auth.role === 'trainer') filter.member = { $in: await User.find({ role: 'member', trainer: req.auth.sub }).distinct('_id') };
  if (req.query.memberId && req.auth.role === 'admin') filter.member = req.query.memberId;
  res.json(await ExerciseAssignment.find(filter).populate('member assignedBy', 'name email role').populate('exercises.exercise').sort({ startDate: -1 }));
}
