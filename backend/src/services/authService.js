// src/services/authService.js
// Stateless JWT helpers — no sessions, no server-side state.
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Sign a JWT containing only the minimum necessary claims.
 * Role is embedded in the token so we can verify it on each request,
 * but we always re-query the DB to confirm the account is still active.
 */
export function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN, algorithm: 'HS256' }
  );
}

/**
 * Verify and decode a JWT. Throws if invalid or expired.
 */
export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
}
