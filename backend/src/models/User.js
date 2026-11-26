import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  passwordHash: { type: String, required: true, select: false },
  refreshTokenHash: { type: String, select: false },
  role: { type: String, enum: ['member', 'trainer', 'admin'], default: 'member', index: true },
  profileImage: { type: String, default: '' },
  age: { type: Number, min: 13, max: 100 },
  weightKg: { type: Number, min: 1, max: 500 },
  heightCm: { type: Number, min: 50, max: 260 },
  goal: { type: String, trim: true, maxlength: 300 },
  gender: { type: String, enum: ['female', 'male', 'non-binary', 'prefer-not-to-say'] },
  level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
  trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  trainerMemberCount: { type: Number, min: 0, max: 3, default: 0 },
  lastSeenAt: { type: Date, index: true },
}, { timestamps: true });

export default mongoose.model('User', userSchema);
