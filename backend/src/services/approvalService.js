// src/services/approvalService.js
// Human Approval Workflow — manages the lifecycle of CONFIRM decisions.
// Approval requests are stored in MongoDB with a 10-minute TTL.

import { randomUUID } from 'crypto';
import { ApprovalRequest } from '../models/ApprovalRequest.js';
import { AuditLog } from '../models/AuditLog.js';
import { getTool } from '../tools/registry.js';
import { logAudit } from './auditService.js';

/**
 * Create a new approval request.
 */
export async function createApprovalRequest({ requestedBy, requestedByEmail, toolName, toolArgs, policyReason }) {
  const approvalId = `apr_${randomUUID().replace(/-/g, '').slice(0, 16)}`;

  const approval = await ApprovalRequest.create({
    approvalId,
    requestedBy,
    requestedByEmail,
    toolName,
    toolArgs,
    policyReason,
  });

  return approval;
}

/**
 * Get an approval request by ID.
 * Employees may only see their own; admins see all.
 */
export async function getApprovalRequest(approvalId, requestingUser) {
  const approval = await ApprovalRequest.findOne({ approvalId }).lean();
  if (!approval) return null;

  // Employees can only see their own approval requests
  if (
    requestingUser.role !== 'admin' &&
    approval.requestedBy.toString() !== requestingUser.id
  ) {
    return null;
  }

  return approval;
}

/**
 * List pending approvals — admin only.
 */
export async function listPendingApprovals() {
  return ApprovalRequest.find({ status: 'pending' })
    .sort({ createdAt: -1 })
    .lean();
}

/**
 * Admin approves a pending request → executes the tool.
 */
export async function approveRequest(approvalId, adminUser, reviewNote = '') {
  const approval = await ApprovalRequest.findOne({ approvalId, status: 'pending' });
  if (!approval) {
    throw Object.assign(new Error('Approval request not found or already resolved'), {
      statusCode: 404,
    });
  }
  if (approval.expiresAt < new Date()) {
    await ApprovalRequest.findOneAndUpdate({ approvalId }, { status: 'timeout' }, { new: false });
    throw Object.assign(new Error('Approval request has expired'), { statusCode: 410 });
  }

  // Look up and execute the tool
  const tool = getTool(approval.toolName);
  if (!tool) {
    throw Object.assign(new Error(`Tool '${approval.toolName}' no longer registered`), {
      statusCode: 500,
    });
  }

  // Reconstruct the original requester for execution context
  const requester = {
    id: approval.requestedBy.toString(),
    email: approval.requestedByEmail,
    role: 'employee', // approval was triggered because employee used a sensitive tool
  };

  let executionResult = null;
  let executionError = null;
  let executed = false;

  try {
    executionResult = await tool.executor(approval.toolArgs, requester);
    executed = true;
  } catch (err) {
    executionError = err.message;
  }

  // Update approval record
  await ApprovalRequest.findOneAndUpdate(
    { approvalId },
    {
      status: executed ? 'approved' : 'rejected',
      reviewedBy: adminUser.id,
      reviewedByEmail: adminUser.email,
      reviewNote,
      reviewedAt: new Date(),
    }
  );

  // Write audit log
  await logAudit({
    userId: approval.requestedBy,
    userEmail: approval.requestedByEmail,
    userRole: requester.role,
    toolName: approval.toolName,
    toolArgs: approval.toolArgs,
    decision: executed ? 'APPROVED' : 'REJECTED',
    reason: executed
      ? `Approved by ${adminUser.email}${reviewNote ? ': ' + reviewNote : ''}`
      : `Execution failed after approval: ${executionError}`,
    executed,
    executionResult: executed ? executionResult : undefined,
    executionError: executionError ?? undefined,
    approvalId,
    approvedBy: adminUser.id,
    approvedAt: new Date(),
    riskScore: 50,
    flags: ['human_approved'],
  });

  return {
    approvalId,
    status: executed ? 'approved' : 'rejected',
    executed,
    result: executionResult,
    error: executionError,
    reviewedBy: adminUser.email,
    reviewNote,
  };
}

/**
 * Admin rejects a pending request.
 */
export async function rejectRequest(approvalId, adminUser, reviewNote = '') {
  const approval = await ApprovalRequest.findOne({ approvalId, status: 'pending' });
  if (!approval) {
    throw Object.assign(new Error('Approval request not found or already resolved'), {
      statusCode: 404,
    });
  }

  await ApprovalRequest.findOneAndUpdate(
    { approvalId },
    {
      status: 'rejected',
      reviewedBy: adminUser.id,
      reviewedByEmail: adminUser.email,
      reviewNote,
      reviewedAt: new Date(),
    }
  );

  await logAudit({
    userId: approval.requestedBy,
    userEmail: approval.requestedByEmail,
    userRole: 'employee',
    toolName: approval.toolName,
    toolArgs: approval.toolArgs,
    decision: 'REJECTED',
    reason: `Rejected by ${adminUser.email}${reviewNote ? ': ' + reviewNote : ''}`,
    executed: false,
    approvalId,
    approvedBy: adminUser.id,
    approvedAt: new Date(),
    riskScore: 50,
    flags: ['human_rejected'],
  });

  return {
    approvalId,
    status: 'rejected',
    rejectedBy: adminUser.email,
    reviewNote,
  };
}
