import DietFood, { DietSheet } from '../models/DietFood.js';
import User from '../models/User.js';
async function canManageMember(req, memberId) { const m = await User.findOne({ _id: memberId, role: 'member' }); return m && (req.auth.role === 'admin' || String(m.trainer) === req.auth.sub); }
export async function listFoods(req, res) { res.json(await DietFood.find().sort({ name: 1 })); }
export async function createFood(req, res) { res.status(201).json(await DietFood.create({ ...req.body, createdBy: req.auth.sub })); }
export async function deleteFood(req, res) { const f = await DietFood.findByIdAndDelete(req.params.id); if (!f) return res.status(404).json({ message: 'Food not found' }); res.status(204).end(); }
export async function assignDiet(req, res) {
  if (!(await canManageMember(req, req.body.memberId))) return res.status(404).json({ message: 'Assigned member not found or unavailable' });
  res.status(201).json(await DietSheet.create({ ...req.body, member: req.body.memberId, assignedBy: req.auth.sub }));
}
export async function listDiets(req, res) {
  let filter = req.auth.role === 'member' ? { member: req.auth.sub } : {};
  if (req.auth.role === 'trainer') filter.member = { $in: await User.find({ role: 'member', trainer: req.auth.sub }).distinct('_id') };
  if (req.query.memberId && req.auth.role === 'admin') filter.member = req.query.memberId;
  res.json(await DietSheet.find(filter).populate('member assignedBy', 'name email role').populate('meals.foods.food').sort({ startDate: -1 }));
}
export async function updateDietChecks(req, res) {
  const sheet = await DietSheet.findById(req.params.id);
  if (!sheet) return res.status(404).json({ message: 'Diet sheet not found' });
  if (req.auth.role === 'member' && String(sheet.member) !== req.auth.sub) return res.status(403).json({ message: 'Access denied' });
  if (req.auth.role === 'trainer' && !(await canManageMember(req, sheet.member))) return res.status(403).json({ message: 'Access denied' });
  for (const change of req.body.checks || []) {
    const targetMeal = sheet.meals.find(m => m.label === change.meal);
    const item = targetMeal?.foods.find(f => String(f.food) === change.foodId);
    if (item) item.checked = Boolean(change.checked);
  }
  await sheet.save();
  res.json(await sheet.populate('meals.foods.food'));
}
export async function updateDietSheet(req, res) {
  const sheet = await DietSheet.findById(req.params.id);
  if (!sheet) return res.status(404).json({ message: 'Diet sheet not found' });
  if (req.auth.role === 'trainer' && !(await canManageMember(req, sheet.member))) return res.status(403).json({ message: 'This member is not assigned to you' });
  for (const key of ['title', 'timePeriodDays', 'meals', 'startDate']) if (req.body[key] !== undefined) sheet[key] = req.body[key];
  await sheet.save();
  res.json(await sheet.populate('member assignedBy', 'name email role').then(s=>s.populate('meals.foods.food')));
}
