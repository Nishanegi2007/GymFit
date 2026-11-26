import Fee from '../models/Fee.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

export async function listFees(req, res) {
  const filter = req.auth.role === 'member' ? { member: req.auth.sub } : {};
  if (req.auth.role === 'trainer') filter.member = { $in: await User.find({ role: 'member', trainer: req.auth.sub }).distinct('_id') };
  if (req.query.memberId && req.auth.role === 'admin') filter.member = req.query.memberId;
  res.json(await Fee.find(filter).populate('member', 'name email').sort({ dueDate: -1 }));
}
export async function createFee(req, res) {
  const member = await User.findOne({ _id: req.body.memberId, role: 'member' });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  if (req.auth.role === 'trainer' && String(member.trainer) !== req.auth.sub) return res.status(403).json({ message: 'This member is not assigned to you' });
  res.status(201).json(await Fee.create({ member: member.id, description: req.body.description, amount: req.body.amount, dueDate: req.body.dueDate, createdBy: req.auth.sub }));
}
export async function deleteFee(req, res) {
  const fee = await Fee.findByIdAndDelete(req.params.id);
  if (!fee) return res.status(404).json({ message: 'Fee not found' });
  res.status(204).end();
}
export async function recordReminder(req, res) {
  const fee = await Fee.findById(req.params.id);
  if (!fee) return res.status(404).json({ message: 'Fee not found' });
  if (req.auth.role === 'trainer' && !(await User.exists({ _id: fee.member, role: 'member', trainer: req.auth.sub }))) return res.status(403).json({ message: 'This member is not assigned to you' });
  if (fee.status === 'paid') return res.status(400).json({ message: 'This fee is already paid' });
  fee.reminderSentAt = new Date();
  await fee.save();
  await Notification.create({ recipient: fee.member, type: 'fee-reminder', title: 'Fee payment reminder', message: `${fee.description} of $${fee.amount} is ${fee.status === 'paid' ? 'paid' : `due ${fee.dueDate.toLocaleDateString()}`}.`, fee: fee.id });
  res.json({ fee, message: 'In-app reminder sent' });
}

async function stripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  const imported = await import('stripe');
  const Stripe = imported.default;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}
export async function createCheckout(req, res) {
  const stripe = await stripeClient();
  if (!stripe) return res.status(503).json({ message: 'Stripe payments are not configured' });
  const fee = await Fee.findOne({ _id: req.params.id, member: req.auth.sub, status: 'unpaid' });
  if (!fee) return res.status(404).json({ message: 'Unpaid fee not found' });
  const origin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const checkout = await stripe.checkout.sessions.create({
    mode: 'payment', client_reference_id: fee.id, billing_address_collection: 'auto',
    line_items: [{ quantity: 1, price_data: { currency: process.env.STRIPE_CURRENCY || 'usd', unit_amount: Math.round(fee.amount * 100), product_data: { name: fee.description } } }],
    metadata: { feeId: fee.id, memberId: req.auth.sub },
    success_url: `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/dashboard?payment=cancelled`,
  });
  fee.stripeSessionId = checkout.id;
  await fee.save();
  res.json({ checkoutUrl: checkout.url });
}
export async function confirmCheckout(req, res) {
  const stripe = await stripeClient();
  if (!stripe) return res.status(503).json({ message: 'Stripe payments are not configured' });
  const checkout = await stripe.checkout.sessions.retrieve(req.query.session_id, { expand: ['payment_intent.latest_charge'] });
  if (checkout.payment_status !== 'paid' || checkout.metadata?.memberId !== req.auth.sub) return res.status(400).json({ message: 'Payment is not completed or does not belong to this account' });
  const fee = await Fee.findOneAndUpdate({ _id: checkout.metadata.feeId, member: req.auth.sub, stripeSessionId: checkout.id }, { status: 'paid', paidAt: new Date() }, { new: true });
  if (!fee) return res.status(404).json({ message: 'Matching fee not found' });
  const paymentIntent = checkout.payment_intent;
  const charge = paymentIntent && typeof paymentIntent === 'object' ? paymentIntent.latest_charge : null;
  res.json({ fee, checkout: { id: checkout.id, paymentStatus: checkout.payment_status, amountTotal: checkout.amount_total, currency: checkout.currency, customerDetails: checkout.customer_details, paymentMethod: paymentIntent?.payment_method_types?.[0] || 'Card', receiptUrl: charge && typeof charge === 'object' ? charge.receipt_url : '' } });
}
export async function stripeWebhook(req, res) {
  const stripe = await stripeClient();
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).send('Stripe webhook is not configured');
  let event;
  try { event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET); }
  catch (err) { return res.status(400).send(`Webhook Error: ${err.message}`); }
  if (event.type === 'checkout.session.completed') {
    const checkout = event.data.object;
    if (checkout.payment_status === 'paid' && checkout.metadata?.feeId) await Fee.findByIdAndUpdate(checkout.metadata.feeId, { status: 'paid', paidAt: new Date(), stripeSessionId: checkout.id });
  }
  res.json({ received: true });
}
