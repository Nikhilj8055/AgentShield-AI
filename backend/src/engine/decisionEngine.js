// src/engine/decisionEngine.js
// Decision Engine — acts on the policy result.
// Returns a structured outcome that the gateway uses to respond or execute.

import { createApprovalRequest } from '../services/approvalService.js';
import { logAudit } from '../services/auditService.js';

/**
 * Process a policy evaluation result and produce the final gateway response.
 *
 * @param {object} policyResult  - from evaluatePolicy()
 * @param {object} user          - authenticated user { id, email, role }
 * @param {object} meta          - { requestId, ipAddress }
 * @returns {Promise<{
 *   decision: string,
 *   executed: boolean,
 *   result: any,
 *   error: string|null,
 *   approvalId: string|null,
 *   auditId: string,
 *   riskScore: number,
 *   flags: string[],
 *   reason: string,
 * }>}
 */
export async function processDecision(policyResult, user, meta = {}) {
  const { decision, reason, riskScore, flags, tool, validatedArgs } = policyResult;

  // ── BLOCK ────────────────────────────────────────────────────
  if (decision === 'BLOCK') {
    const audit = await logAudit({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      toolName: policyResult.tool?.name ?? 'unknown',
      toolArgs: validatedArgs ?? {},
      decision: 'BLOCK',
      reason,
      executed: false,
      riskScore,
      flags,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return {
      decision: 'BLOCK',
      executed: false,
      result: null,
      error: reason,
      approvalId: null,
      auditId: audit._id.toString(),
      riskScore,
      flags,
      reason,
    };
  }

  // ── CONFIRM (needs human approval) ───────────────────────────
  if (decision === 'CONFIRM') {
    const approval = await createApprovalRequest({
      requestedBy: user.id,
      requestedByEmail: user.email,
      toolName: tool.name,
      toolArgs: validatedArgs,
      policyReason: reason,
    });

    const audit = await logAudit({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      toolName: tool.name,
      toolArgs: validatedArgs,
      decision: 'CONFIRM',
      reason,
      executed: false,
      approvalId: approval.approvalId,
      riskScore,
      flags,
      requestId: meta.requestId,
      ipAddress: meta.ipAddress,
    });

    return {
      decision: 'CONFIRM',
      executed: false,
      result: null,
      error: null,
      approvalId: approval.approvalId,
      auditId: audit._id.toString(),
      riskScore,
      flags,
      reason,
      message: 'Tool execution requires admin approval. Use the approvalId to track status.',
    };
  }

  // ── ALLOW — execute the tool ──────────────────────────────────
  let executionResult = null;
  let executionError = null;
  let executed = false;

  try {
    executionResult = await tool.executor(validatedArgs, user);
    executed = true;
  } catch (err) {
    executionError = err.message;
  }

  const audit = await logAudit({
    userId: user.id,
    userEmail: user.email,
    userRole: user.role,
    toolName: tool.name,
    toolArgs: validatedArgs,
    decision: executed ? 'ALLOW' : 'BLOCK',
    reason: executionError ? `Execution failed: ${executionError}` : reason,
    executed,
    executionResult: executed ? executionResult : undefined,
    executionError: executionError ?? undefined,
    riskScore,
    flags,
    requestId: meta.requestId,
    ipAddress: meta.ipAddress,
  });

  if (!executed) {
    return {
      decision: 'BLOCK',
      executed: false,
      result: null,
      error: executionError,
      approvalId: null,
      auditId: audit._id.toString(),
      riskScore,
      flags,
      reason: `Tool execution failed: ${executionError}`,
    };
  }

  return {
    decision: 'ALLOW',
    executed: true,
    result: executionResult,
    error: null,
    approvalId: null,
    auditId: audit._id.toString(),
    riskScore,
    flags,
    reason,
  };
}
