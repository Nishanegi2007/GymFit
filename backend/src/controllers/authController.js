import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { issueTokens } from '../config/tokens.js';

const publicUser = user => ({ id: user.id, name: user.name, email: user.email, role: user.role });
const digest = value => crypto.createHash('sha256').update(value).digest('hex');

export async function register(req, res) {
  const { name, email, password } = req.body;
  const role = req.body.role || 'member';
  if (!['member', 'trainer'].includes(role)) return res.status(400).json({ message: 'Registration role must be member or trainer' });
  if (!name || !email || !password || password.length < 8) return res.status(400).json({ message: 'Name, valid email, and password (at least 8 characters) are required' });
  const user = await User.create({ name, email, role, passwordHash: await bcrypt.hash(password, 12) });
  const tokens = issueTokens(user);
  user.refreshTokenHash = digest(tokens.refreshToken);
  await user.save();
  res.status(201).json({ user: publicUser(user), ...tokens });
}

export async function login(req, res) {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(req.body.password || '', user.passwordHash))) return res.status(401).json({ message: 'Invalid email or password' });
  if (req.body.role && req.body.role !== user.role) return res.status(403).json({ message: `This account is registered as ${user.role}` });
  const tokens = issueTokens(user);
  user.refreshTokenHash = digest(tokens.refreshToken);
  await user.save();
  res.json({ user: publicUser(user), ...tokens });
}

export async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ message: 'Refresh token required' });
  try {
    const claims = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    if (claims.type !== 'refresh') return res.status(401).json({ message: 'Invalid refresh token' });
    const user = await User.findById(claims.sub).select('+refreshTokenHash');
    if (!user?.refreshTokenHash || user.refreshTokenHash !== digest(refreshToken)) return res.status(401).json({ message: 'Refresh token revoked or invalid' });
    const tokens = issueTokens(user);
    user.refreshTokenHash = digest(tokens.refreshToken);
    await user.save();
    res.json(tokens);
  } catch { res.status(401).json({ message: 'Invalid or expired refresh token' }); }
}

export async function logout(req, res) {
  const user = await User.findById(req.auth.sub).select('+refreshTokenHash');
  if (user) { user.refreshTokenHash = undefined; await user.save(); }
  res.json({ message: 'Logged out' });
}

export async function me(req, res) {
  const user = await User.findById(req.auth.sub);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: publicUser(user) });
}
