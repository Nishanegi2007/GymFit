import Plan from '../models/Plan.js';
import Subscription from '../models/Subscription.js';
import User from '../models/User.js';

export async function subscribe(req, res) {
  const plan = await Plan.findOne({ _id: req.body.planId, active: true });
  if (!plan) return res.status(404).json({ message: 'Active plan not found' });
  const startDate = req.body.startDate ? new Date(req.body.startDate) : new Date();
  if (Number.isNaN(startDate.getTime())) return res.status(400).json({ message: 'Invalid start date' });
  const expiryDate = new Date(startDate);
  expiryDate.setDate(expiryDate.getDate() + plan.durationDays);
  const current = await Subscription.findOne({ member: req.auth.sub, status: 'active' }).sort({ createdAt: -1 });
  if (current && String(current.plan) === String(plan.id) && current.expiryDate > new Date()) return res.json(await current.populate('plan'));
  await Subscription.updateMany({ member: req.auth.sub, status: 'active' }, { $set: { status: 'cancelled' } });
  try {
    const subscription = await Subscription.create({ member: req.auth.sub, plan: plan.id, startDate, expiryDate, amountPaid: plan.price });
    res.status(201).json(await subscription.populate('plan'));
  } catch (error) {
    if (error.code !== 11000) throw error;
    const active = await Subscription.findOne({ member: req.auth.sub, status: 'active' }).sort({ createdAt: -1 }).populate('plan');
    if (!active) throw error;
    res.json(active);
  }
}

export async function cancelSubscription(req, res) {
  const subscription = await Subscription.findOne({
    _id: req.params.id,
    member: req.auth.sub,
    status: 'active',
  });
  if (!subscription) return res.status(404).json({ message: 'Active subscription not found' });

  subscription.status = 'cancelled';
  await subscription.save();
  await subscription.deleteOne();
  res.json({ message: 'Subscription cancelled and removed' });
}

export async function listSubscriptions(req, res) {
  let filter;
  if (req.auth.role === 'admin') filter = {};
  else if (req.auth.role === 'trainer') {
    const assignedMembers = await User.find({ role: 'member', trainer: req.auth.sub }).distinct('_id');
    filter = { member: { $in: assignedMembers } };
  } else filter = { member: req.auth.sub };
  res.json(await Subscription.find(filter).populate('plan member', 'name email role').sort({ createdAt: -1 }));
}

export async function expiringMemberships(req, res) {
  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
  const now = new Date();
  const end = new Date(now.getTime() + days * 86400000);
  const subscriptions = await Subscription.find({ status: 'active', expiryDate: { $gte: now, $lte: end } })
    .populate('member', 'name email').populate('plan', 'name price').sort({ expiryDate: 1 });
  res.json(subscriptions);
}
