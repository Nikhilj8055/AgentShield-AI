// src/routes/approvals.js
// Human Approval Workflow API
// - Employees: view their own pending approvals
// - Admins: list all pending, approve or reject

import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  getApprovalRequest,
  listPendingApprovals,
  approveRequest,
  rejectRequest,
} from '../services/approvalService.js';

const router = Router();

// All approval routes require authentication
router.use(authenticate);

const reviewSchema = z.object({
  reviewNote: z.string().max(500).optional().default(''),
});

// GET /api/approvals/pending — admin only
router.get('/pending', requireRole('admin'), async (req, res, next) => {
  try {
    const pending = await listPendingApprovals();
    res.json({ pending, count: pending.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/approvals/:approvalId — employee sees own, admin sees all
router.get('/:approvalId', async (req, res, next) => {
  try {
    const approval = await getApprovalRequest(req.params.approvalId, req.user);
    if (!approval) {
      return res.status(404).json({ error: 'Approval request not found' });
    }
    res.json({ approval });
  } catch (err) {
    next(err);
  }
});

// POST /api/approvals/:approvalId/approve — admin only
router.post(
  '/:approvalId/approve',
  requireRole('admin'),
  validate(reviewSchema),
  async (req, res, next) => {
    try {
      const result = await approveRequest(
        req.params.approvalId,
        req.user,
        req.validatedBody.reviewNote
      );
      res.json({ message: 'Request approved and executed', ...result });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/approvals/:approvalId/reject — admin only
router.post(
  '/:approvalId/reject',
  requireRole('admin'),
  validate(reviewSchema),
  async (req, res, next) => {
    try {
      const result = await rejectRequest(
        req.params.approvalId,
        req.user,
        req.validatedBody.reviewNote
      );
      res.json({ message: 'Request rejected', ...result });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
