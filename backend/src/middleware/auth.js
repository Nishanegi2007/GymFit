import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  try {
    req.auth = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    User.updateOne({ _id: req.auth.sub }, { $set: { lastSeenAt: new Date() } }).catch(() => {});
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired access token' });
  }
}

export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.auth?.role)) return res.status(403).json({ message: 'You do not have permission to access this resource' });
  next();
};
