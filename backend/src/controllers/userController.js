import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import User from '../models/User.js';

const safeFields = 'name email role profileImage age weightKg heightCm goal level gender trainer createdAt lastSeenAt';
async function reserveTrainerSlot(trainerId) {
  let trainer = await User.findOne({ _id: trainerId, role: 'trainer' }).select('trainerMemberCount');
  if (!trainer) return null;
  if (trainer.trainerMemberCount == null) {
    const count = await User.countDocuments({ role: 'member', trainer: trainerId });
    await User.updateOne({ _id: trainerId, role: 'trainer', trainerMemberCount: { $exists: false } }, { $set: { trainerMemberCount: count } });
  }
  return User.findOneAndUpdate({ _id: trainerId, role: 'trainer', trainerMemberCount: { $lt: 3 } }, { $inc: { trainerMemberCount: 1 } }, { new: true });
}
async function releaseTrainerSlot(trainerId) {
  if (trainerId) await User.updateOne({ _id: trainerId, role: 'trainer', trainerMemberCount: { $gt: 0 } }, { $inc: { trainerMemberCount: -1 } });
}
export async function profile(req, res) {
  res.json({ user: await User.findById(req.auth.sub).select(safeFields).populate('trainer', 'name email profileImage') });
}
export async function updateProfile(req, res) {
  const allowed = ['name', 'age', 'weightKg', 'heightCm', 'goal', 'level'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  const user = await User.findByIdAndUpdate(req.auth.sub, updates, { new: true, runValidators: true }).select(safeFields).populate('trainer', 'name email profileImage');
  res.json({ user });
}
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.auth.sub).select('+passwordHash');
  if (!user || !(await bcrypt.compare(currentPassword || '', user.passwordHash))) return res.status(400).json({ message: 'Current password is incorrect' });
  if (typeof newPassword !== 'string' || newPassword.length < 8) return res.status(400).json({ message: 'New password must be at least 8 characters' });
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.refreshTokenHash = undefined;
  await user.save();
  res.json({ message: 'Password changed. Sign in again to continue.' });
}
export async function uploadProfileImage(req, res) {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return res.status(503).json({ message: 'Cloudinary is not configured' });
  if (!req.file) return res.status(400).json({ message: 'Image file is required' });
  const { v2: cloudinary } = await import('cloudinary');
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
  const image = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: 'gymfit/profiles', resource_type: 'image' }, (error, result) => error ? reject(error) : resolve(result));
    stream.end(req.file.buffer);
  });
  const user = await User.findByIdAndUpdate(req.auth.sub, { profileImage: image.secure_url }, { new: true }).select(safeFields);
  res.json({ user });
}
export async function listUsers(req, res) {
  const page = Math.max(Number(req.query.page) || 1, 1), limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const role = req.filterRole || req.query.role;
  if (role && !['member', 'trainer', 'admin'].includes(role)) return res.status(400).json({ message: 'Invalid role filter' });
  const filter = role ? { role } : { role: { $in: req.auth.role === 'trainer' ? ['member', 'trainer'] : ['member', 'trainer', 'admin'] } };
  if (req.auth.role === 'trainer' && role !== 'trainer') {
    if (role === 'member') filter.trainer = req.auth.sub;
    else filter.$or = [{ role: 'trainer' }, { role: 'member', trainer: req.auth.sub }];
  }
  const [users, total] = await Promise.all([User.find(filter).select(safeFields).populate('trainer', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), User.countDocuments(filter)]);
  res.json({ users, page, pages: Math.ceil(total / limit), total });
}
export async function getPerson(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid user id' });
  const person = await User.findById(req.params.id).select(safeFields).populate('trainer', 'name email profileImage');
  if (!person) return res.status(404).json({ message: 'User not found' });
  if (person.role === 'admin' && req.auth.role !== 'admin') return res.status(403).json({ message: 'Access denied' });
  if (req.auth.role === 'member' && person.role === 'member' && person.id !== req.auth.sub) return res.status(403).json({ message: 'Members can only view their own profile and trainer profiles' });
  if (req.auth.role === 'trainer' && person.role === 'member' && String(person.trainer?._id) !== req.auth.sub) return res.status(403).json({ message: 'This member is not assigned to you' });
  res.json({ user: person });
}
export async function createManagedUser(req, res) {
  const role = req.body.role;
  const allowed = req.auth.role === 'admin' ? ['member', 'trainer'] : ['member'];
  if (!allowed.includes(role)) return res.status(400).json({ message: 'This role cannot be created by your account' });
  if (!req.body.name || !req.body.email || !req.body.password || req.body.password.length < 8) return res.status(400).json({ message: 'Name, email, and password (at least 8 characters) are required' });
  const trainerAssignment = req.auth.role === 'trainer' ? await reserveTrainerSlot(req.auth.sub) : null;
  if (req.auth.role === 'trainer' && !trainerAssignment) return res.status(409).json({ message: 'A trainer can manage a maximum of three members' });
  let user;
  try { user = await User.create({ name: req.body.name, email: req.body.email, role, passwordHash: await bcrypt.hash(req.body.password, 12), age: req.body.age, weightKg: req.body.weightKg, heightCm: req.body.heightCm, gender: req.body.gender, goal: req.body.goal, level: req.body.level || 'beginner', trainer: req.auth.role === 'trainer' ? req.auth.sub : undefined }); }
  catch (error) { if (req.auth.role === 'trainer') await releaseTrainerSlot(req.auth.sub); throw error; }
  res.status(201).json({ user: await User.findById(user.id).select(safeFields) });
}
export async function updateManagedUser(req, res) {
  const allowed = ['name', 'age', 'weightKg', 'heightCm', 'goal', 'level', 'gender', 'role'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if (updates.role && !['member', 'trainer', 'admin'].includes(updates.role)) return res.status(400).json({ message: 'Invalid role' });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (updates.role && updates.role !== user.role) {
    if (user.role === 'member') await releaseTrainerSlot(user.trainer);
    if (user.role === 'trainer') await User.updateMany({ role: 'member', trainer: user.id }, { $unset: { trainer: 1 } });
    user.trainer = undefined;
  }
  Object.assign(user, updates);
  await user.save();
  res.json({ user: await User.findById(user.id).select(safeFields) });
}
export async function deleteManagedUser(req, res) {
  if (req.params.id === req.auth.sub) return res.status(400).json({ message: 'You cannot delete your own account here' });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'member') await releaseTrainerSlot(user.trainer);
  if (user.role === 'trainer') await User.updateMany({ role: 'member', trainer: user.id }, { $unset: { trainer: 1 } });
  await user.deleteOne();
  res.status(204).end();
}
export async function assignTrainer(req, res) {
  const member = await User.findOne({ _id: req.params.memberId, role: 'member' });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  if (!req.body.trainerId) {
    await releaseTrainerSlot(member.trainer);
    member.trainer = undefined;
    await member.save();
    return res.json({ user: await User.findById(member.id).select(safeFields).populate('trainer', 'name email') });
  }
  const trainer = await User.findOne({ _id: req.body.trainerId, role: 'trainer' });
  if (!trainer) return res.status(404).json({ message: 'Trainer not found' });
  if (String(member.trainer || '') === String(trainer.id)) return res.json({ user: await User.findById(member.id).select(safeFields).populate('trainer', 'name email') });
  if (!(await reserveTrainerSlot(trainer.id))) return res.status(409).json({ message: 'This trainer already manages three members' });
  const previousTrainer = member.trainer;
  member.trainer = trainer.id;
  try { await member.save(); } catch (error) { await releaseTrainerSlot(trainer.id); throw error; }
  await releaseTrainerSlot(previousTrainer);
  res.json({ user: await User.findById(member.id).select(safeFields).populate('trainer', 'name email') });
}
