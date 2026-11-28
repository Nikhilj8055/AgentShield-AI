// src/services/auditService.js
// Writes immutable audit records to MongoDB.
// Every tool decision (ALLOW, BLOCK, CONFIRM) is recorded here.

import { AuditLog } from '../models/AuditLog.js';

/**
 * Create an audit log entry.
 * @param {object} data - audit fields
 * @returns {Promise<AuditLog>}
 */
export async function logAudit(data) {
  try {
    const log = await AuditLog.create(data);
    return log;
  } catch (err) {
    // Audit logging must never crash the application.
    // If Atlas is temporarily unreachable, log to console and continue.
    console.error('[AuditService] Failed to write audit log:', err.message, data);
    // Return a minimal stub so callers still get an auditId
    return { _id: 'audit-write-failed', ...data };
  }
}

/**
 * Query paginated audit logs for a user or globally (admin).
 */
export async function getAuditLogs({ userId, role, page = 1, limit = 20, decision, toolName }) {
  const filter = {};

  // Employees only see their own logs
  if (role !== 'admin') filter.userId = userId;
  if (decision) filter.decision = decision;
  if (toolName) filter.toolName = toolName;

  const skip = (page - 1) * limit;
  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
}

/**
 * Dashboard stats for a user (or all users for admin).
 */
export async function getAuditStats(userId, role) {
  const matchStage = role === 'admin' ? {} : { userId: userId };

  const stats = await AuditLog.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$decision',
        count: { $sum: 1 },
        avgRiskScore: { $avg: '$riskScore' },
      },
    },
  ]);

  const result = { ALLOW: 0, BLOCK: 0, CONFIRM: 0, APPROVED: 0, REJECTED: 0 };
  stats.forEach(({ _id, count }) => {
    if (_id in result) result[_id] = count;
  });

  const total = Object.values(result).reduce((a, b) => a + b, 0);
  return { ...result, total };
}
