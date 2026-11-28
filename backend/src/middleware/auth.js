// src/middleware/auth.js
// Protects routes — verifies the JWT and loads the live user from DB.
// SECURITY: We re-fetch the user from MongoDB on every request so that:
//   - Deactivated accounts are blocked even if their token is still valid.
//   - The role used in downstream middleware comes from the DB, not the token.

import { verifyToken } from '../services/authService.js';
import { User } from '../models/User.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or malformed Authorization header' });
    }

    const token = authHeader.slice(7);
    let decoded;
    try {
      decoded = verifyToken(token);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Load fresh user from DB — never trust the token's role claim alone
    const user = await User.findById(decoded.sub).select('+passwordHash').lean();
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Account not found or deactivated' });
    }

    // Attach to request — role is sourced from DB, not the token
    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,         // <-- DB authoritative, not token claim
      name: user.name,
    };

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Role-guard factory — use after authenticate().
 * Never trust req.body.role or any client-supplied role.
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${roles.join(' or ')}`,
      });
    }
    next();
  };
}
