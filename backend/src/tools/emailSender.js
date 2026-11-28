// src/tools/emailSender.js
// Mock Email Sender — logs emails to the audit trail instead of actually sending.
// In production: integrate with Resend, SendGrid, or AWS SES.

// Blocked domains — no emails sent to these regardless of role
const BLOCKED_DOMAINS = ['tempmail.com', 'guerrillamail.com', 'mailinator.com', '10minutemail.com'];

// Admin-only recipient domains (external domains need admin approval)
const INTERNAL_DOMAIN = 'agentshield.internal';

/**
 * @param {object} args  - { to, subject, body }
 * @param {object} user  - { id, email, role }
 * @returns {object}     - { messageId, sentAt, ... }
 */
export async function emailSenderTool(args, user) {
  const { to, subject, body } = args;
  const recipientDomain = to.split('@')[1]?.toLowerCase() ?? '';

  // Block disposable email domains
  if (BLOCKED_DOMAINS.includes(recipientDomain)) {
    throw Object.assign(
      new Error(`Sending to ${recipientDomain} is blocked by security policy`),
      { statusCode: 403 }
    );
  }

  // Employees can only send to internal domain without admin approval
  // (approval is handled by the gateway/policy engine — this is a double-check)
  if (user.role !== 'admin' && recipientDomain !== INTERNAL_DOMAIN) {
    throw Object.assign(
      new Error(`Employees may only send to ${INTERNAL_DOMAIN} without admin approval`),
      { statusCode: 403 }
    );
  }

  // Mock send — in production, call your email service here
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  return {
    messageId,
    to,
    subject,
    body: body.slice(0, 100) + (body.length > 100 ? '...' : ''), // truncate in response
    sentAt: new Date().toISOString(),
    sentBy: user.email,
    status: 'queued', // mock — not actually sent
  };
}
