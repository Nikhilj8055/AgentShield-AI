// src/middleware/securityGateway.js
// The Security Gateway — the single mandatory checkpoint for ALL tool executions.
//
// DESIGN PRINCIPLE: No tool can be called without passing through this middleware.
// The gateway:
//   1. Verifies the authenticated user identity (from DB, never from client)
//   2. Validates tool name and arguments (Zod)
//   3. Runs the policy engine (ALLOW / BLOCK / CONFIRM)
//   4. Runs the decision engine (execute or halt)
//   5. Returns a structured response with auditId
//
// This middleware is called by the /api/gateway/invoke route.

import { evaluatePolicy } from '../engine/policyEngine.js';
import { processDecision } from '../engine/decisionEngine.js';
import { randomUUID } from 'crypto';

export async function securityGateway(req, res, next) {
  try {
    // req.user is set by the authenticate() middleware — always from DB
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Gateway: unauthenticated request' });
    }

    const { toolName, args } = req.body;

    // Basic presence check before policy engine
    if (!toolName || typeof toolName !== 'string') {
      return res.status(400).json({ error: 'Gateway: toolName is required and must be a string' });
    }

    // Sanitise tool name — only alphanumeric and underscores
    if (!/^[a-zA-Z0-9_]+$/.test(toolName)) {
      return res.status(400).json({ error: 'Gateway: toolName contains invalid characters' });
    }

    const requestId = randomUUID();
    const ipAddress = req.ip ?? req.headers['x-forwarded-for'] ?? 'unknown';

    // ── Policy Evaluation ────────────────────────────────────────
    const policyResult = await evaluatePolicy(toolName, args, user);

    // ── Decision Execution ───────────────────────────────────────
    const outcome = await processDecision(policyResult, user, { requestId, ipAddress });

    // Map decision to HTTP status
    const statusMap = {
      ALLOW: 200,
      BLOCK: 403,
      CONFIRM: 202, // Accepted — pending approval
    };
    const httpStatus = statusMap[outcome.decision] ?? 200;

    return res.status(httpStatus).json({
      requestId,
      ...outcome,
    });
  } catch (err) {
    next(err);
  }
}
