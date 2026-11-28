// src/routes/audit.js
// Audit Log API — read-only access to the immutable audit trail.
// Employees see only their own records; admins see everything.

import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { getAuditLogs, getAuditStats } from '../services/auditService.js';

const router = Router();

router.use(authenticate);

// GET /api/audit/logs?page=1&limit=20&decision=BLOCK&toolName=read_file
router.get('/logs', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const { decision, toolName } = req.query;

    const data = await getAuditLogs({
      userId: req.user.id,
      role: req.user.role,
      page,
      limit,
      decision,
      toolName,
    });

    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/audit/stats — decision counts and averages
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await getAuditStats(req.user.id, req.user.role);
    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

export default router;
