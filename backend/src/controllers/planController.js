import Plan from '../models/Plan.js';

export async function listPlans(req, res) {
  res.json(await Plan.find(req.auth?.role === 'admin' ? {} : { active: true }).sort({ price: 1 }));
}
export async function createPlan(req, res) {
  res.status(201).json(await Plan.create(req.body));
}
export async function updatePlan(req, res) {
  const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!plan) return res.status(404).json({ message: 'Plan not found' });
  res.json(plan);
}
export async function deletePlan(req, res) {
  const plan = await Plan.findByIdAndDelete(req.params.id);
  if (!plan) return res.status(404).json({ message: 'Plan not found' });
  res.status(204).end();
}
