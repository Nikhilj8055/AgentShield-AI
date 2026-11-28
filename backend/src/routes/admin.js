// src/routes/admin.js
// Admin-only utilities — user management, system seed.
// All routes require authenticate + requireRole('admin').

import { Router } from 'express';
import { z } from 'zod';
import { User, ROLES } from '../models/User.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

const updateRoleSchema = z.object({
  role: z.enum(ROLES),
});

// GET /api/admin/users — list all users
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().lean();
    res.json({ users: users.map((u) => ({ ...u, passwordHash: undefined })) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:userId/role — change a user's role
router.patch('/users/:userId/role', validate(updateRoleSchema), async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { role: req.validatedBody.role },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'Role updated', user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:userId/deactivate
router.patch('/users/:userId/deactivate', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isActive: false },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deactivated', user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/seed — create initial admin (only if no admin exists)
router.post('/seed', async (req, res, next) => {
  try {
    const existing = await User.findOne({ role: 'admin' });
    if (existing) {
      return res.status(409).json({ error: 'Admin already exists' });
    }
    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@agentshield.internal',
      passwordHash: 'AdminPass123!',
      role: 'admin',
    });
    res.status(201).json({ message: 'Admin created', user: admin.toSafeObject() });
  } catch (err) {
    next(err);
  }
});

export default router;
