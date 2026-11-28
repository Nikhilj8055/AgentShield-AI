// src/models/AuditLog.js
// Immutable audit trail — every tool decision is permanently recorded.
import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    // Who triggered the action
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userEmail: { type: String, required: true },
    userRole: { type: String, required: true },

    // What was requested
    toolName: { type: String, required: true, index: true },
    toolArgs: { type: mongoose.Schema.Types.Mixed, default: {} },

    // Security decision
    decision: {
      type: String,
      enum: ['ALLOW', 'BLOCK', 'CONFIRM', 'APPROVED', 'REJECTED', 'TIMEOUT'],
      required: true,
      index: true,
    },
    reason: { type: String, required: true },

    // Execution outcome
    executed: { type: Boolean, default: false },
    executionResult: { type: mongoose.Schema.Types.Mixed },
    executionError: { type: String },

    // Human-approval tracking
    approvalId: { type: String, index: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },

    // Risk metadata
    riskScore: { type: Number, min: 0, max: 100, default: 0 },
    flags: [{ type: String }],

    // Request tracing
    requestId: { type: String },
    ipAddress: { type: String },
  },
  {
    timestamps: true,
    // Never allow updates — audit logs are append-only
  }
);

// Prevent updates after creation (audit integrity)
auditLogSchema.pre('findOneAndUpdate', function () {
  throw new Error('AuditLog records are immutable');
});
auditLogSchema.pre('updateOne', function () {
  throw new Error('AuditLog records are immutable');
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
