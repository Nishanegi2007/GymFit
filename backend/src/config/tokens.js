import jwt from 'jsonwebtoken';

export function issueTokens(user) {
  const claims = { sub: user.id, role: user.role };
  return {
    accessToken: jwt.sign(claims, process.env.JWT_ACCESS_SECRET, { expiresIn: process.env.ACCESS_TOKEN_TTL || '15m' }),
    refreshToken: jwt.sign({ sub: user.id, type: 'refresh' }, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.REFRESH_TOKEN_TTL || '7d' }),
  };
}
