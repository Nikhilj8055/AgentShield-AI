// src/routes/auth.js
// Authentication routes — register, login, get current user.
// Role is NEVER accepted from request body — it defaults to 'employee'.
// Only a seeded admin or another admin can elevate a user's role.

import { Router } from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { signToken } from '../services/authService.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  email: z.string().email().toLowerCase(),
  password: z.string().min(8).max(128),
  // role field deliberately NOT accepted — server always assigns 'employee'
});

const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1),
});

// POST /api/auth/register
router.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password } = req.validatedBody;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Role is always 'employee' on self-registration — never client-supplied
    const user = await User.create({
      name,
      email,
      passwordHash: password,  // pre-save hook hashes this
      role: 'employee',
    });

    const token = signToken(user);

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;

    // Include passwordHash for verification
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await user.verifyPassword(password))) {
      // Generic message prevents user enumeration
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }

    // Update last login timestamp
    await User.findByIdAndUpdate(user._id, { lastLoginAt: new Date() });

    const token = signToken(user);
    res.json({
      message: 'Login successful',
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me — requires authentication
router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

export default router;
