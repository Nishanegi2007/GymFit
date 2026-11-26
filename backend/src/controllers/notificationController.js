import Notification from '../models/Notification.js';
export async function listNotifications(req, res) { res.json(await Notification.find({ recipient: req.auth.sub }).sort({ createdAt: -1 }).limit(50)); }
export async function markNotificationRead(req, res) {
  const item = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.auth.sub }, { readAt: new Date() }, { new: true });
  if (!item) return res.status(404).json({ message: 'Notification not found' });
  res.json(item);
}
