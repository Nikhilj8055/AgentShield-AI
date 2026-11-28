// src/models/ApprovalRequest.js
// Tracks human-approval workflow state for CONFIRM decisions.
import mongoose from 'mongoose';

const approvalSchema = new mongoose.Schema(
  {
    approvalId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    // Requesting user
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requestedByEmail: { type: String, required: true },

    // Tool details
    toolName: { type: String, required: true },
    toolArgs: { type: mongoose.Schema.Types.Mixed, default: {} },
    policyReason: { type: String, required: true },

    // State machine: pending → approved | rejected | timeout
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'timeout'],
      default: 'pending',
      index: true,
    },

    // Reviewer (must be an admin)
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedByEmail: { type: String },
    reviewNote: { type: String },
    reviewedAt: { type: Date },

    // Auto-expire after 10 minutes
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 10 * 60 * 1000),
      index: { expireAfterSeconds: 0 }, // MongoDB TTL
    },
  },
  { timestamps: true }
);

export const ApprovalRequest = mongoose.model('ApprovalRequest', approvalSchema);
