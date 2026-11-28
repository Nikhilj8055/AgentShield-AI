// src/routes/gateway.js
// The Security Gateway API — the only way for AI agents / clients to invoke tools.
// Every request goes through the security gateway middleware.

import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { securityGateway } from '../middleware/securityGateway.js';
import { toolLimiter } from '../middleware/rateLimiter.js';
import { listToolsForRole } from '../tools/registry.js';

const router = Router();

// All gateway routes require authentication
router.use(authenticate);
router.use(toolLimiter);

// POST /api/gateway/invoke
// Body: { toolName: string, args: object }
// This is the ONLY entry point for tool execution.
router.post('/invoke', securityGateway);

// GET /api/gateway/tools — list tools available for the authenticated user's role
router.get('/tools', (req, res) => {
  const tools = listToolsForRole(req.user.role);
  res.json({ role: req.user.role, tools });
});

export default router;
