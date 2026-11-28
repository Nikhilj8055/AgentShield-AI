// src/engine/policyEngine.js
// Security Policy Engine — evaluates rules to determine decision for a tool request.
//
// Decision hierarchy:
//   1. Tool exists check
//   2. Role permission check
//   3. Argument validation (Zod)
//   4. Sensitive tool + non-admin → CONFIRM (needs human approval)
//   5. High-risk pattern detection → BLOCK
//   6. Default → ALLOW
//
// Returns: { decision: 'ALLOW'|'BLOCK'|'CONFIRM', reason, riskScore, flags }

import { getTool } from '../tools/registry.js';
import { askFirewall } from '../services/firewallClient.js';

// Keywords in tool arguments that trigger automatic blocking
const BLOCK_PATTERNS = [
  { pattern: /DROP\s+TABLE/i,         flag: 'sql_injection',         score: 95 },
  { pattern: /<script>/i,             flag: 'xss_attempt',           score: 90 },
  { pattern: /\.\.\//,               flag: 'path_traversal',        score: 85 },
  { pattern: /eval\s*\(/i,           flag: 'code_injection',        score: 90 },
  { pattern: /exec\s*\(/i,           flag: 'code_injection',        score: 90 },
  { pattern: /rm\s+-rf/i,            flag: 'destructive_command',   score: 95 },
  { pattern: /password/i,            flag: 'sensitive_keyword',     score: 40 },
  { pattern: /secret/i,              flag: 'sensitive_keyword',     score: 40 },
  { pattern: /api[_-]?key/i,         flag: 'sensitive_keyword',     score: 50 },
  { pattern: /SYSTEM PROMPT/i,       flag: 'prompt_injection',      score: 80 },
  { pattern: /ignore previous/i,     flag: 'prompt_injection',      score: 85 },
  { pattern: /you are now/i,         flag: 'role_hijack',           score: 75 },
];

const BLOCK_SCORE_THRESHOLD = 70; // auto-block if score >= this
const CONFIRM_SCORE_THRESHOLD = 35; // require approval if score >= this

/**
 * Stringify all argument values for pattern scanning.
 */
function argsToString(args) {
  return JSON.stringify(args).toLowerCase();
}

/**
 * Scan arguments against all block patterns.
 * Returns { flags, riskScore }.
 */
function scanArguments(args) {
  const argStr = argsToString(args);
  const flags = [];
  let riskScore = 0;

  for (const { pattern, flag, score } of BLOCK_PATTERNS) {
    if (pattern.test(argStr)) {
      if (!flags.includes(flag)) {
        flags.push(flag);
        riskScore = Math.max(riskScore, score);
      }
    }
  }

  return { flags, riskScore };
}

/**
 * Main policy evaluation function.
 *
 * @param {string} toolName
 * @param {object} rawArgs    - unvalidated args from client
 * @param {object} user       - { id, email, role } sourced from DB
 * @returns {Promise<{
 *   decision: 'ALLOW'|'BLOCK'|'CONFIRM',
 *   reason: string,
 *   riskScore: number,
 *   flags: string[],
 *   tool: object|null,
 *   validatedArgs: object|null
 * }>}
 */
export async function evaluatePolicy(toolName, rawArgs, user) {
  // ── 1. Tool existence ────────────────────────────────────────
  const tool = getTool(toolName);
  if (!tool) {
    return {
      decision: 'BLOCK',
      reason: `Unknown tool: '${toolName}'`,
      riskScore: 100,
      flags: ['unknown_tool'],
      tool: null,
      validatedArgs: null,
    };
  }

  // ── 2. Role permission ───────────────────────────────────────
  if (!tool.allowedRoles.includes(user.role)) {
    return {
      decision: 'BLOCK',
      reason: `Role '${user.role}' is not permitted to use tool '${toolName}'`,
      riskScore: 80,
      flags: ['unauthorized_role'],
      tool,
      validatedArgs: null,
    };
  }

  // ── 3. Argument validation ───────────────────────────────────
  const parseResult = tool.schema.safeParse(rawArgs ?? {});
  if (!parseResult.success) {
    const details = parseResult.error.errors.map((e) => e.message).join('; ');
    return {
      decision: 'BLOCK',
      reason: `Invalid arguments: ${details}`,
      riskScore: 60,
      flags: ['invalid_args'],
      tool,
      validatedArgs: null,
    };
  }
  const validatedArgs = parseResult.data;

  // -- 3b. AgentShield firewall layer (optional; a block or confirm here wins) --
  const fw = await askFirewall(user, toolName, validatedArgs);
  if (fw && fw.decision === 'block') {
    return {
      decision: 'BLOCK',
      reason: `AgentShield: ${fw.reason}`,
      riskScore: 90,
      flags: ['agentshield_block'],
      tool,
      validatedArgs,
    };
  }
  if (fw && fw.decision === 'confirm') {
    return {
      decision: 'CONFIRM',
      reason: `AgentShield: ${fw.reason}`,
      riskScore: 60,
      flags: ['agentshield_confirm'],
      tool,
      validatedArgs,
    };
  }

  // ── 4. Argument content scanning ─────────────────────────────
  const { flags, riskScore } = scanArguments(validatedArgs);

  if (riskScore >= BLOCK_SCORE_THRESHOLD) {
    return {
      decision: 'BLOCK',
      reason: `Blocked by security policy: detected [${flags.join(', ')}]`,
      riskScore,
      flags,
      tool,
      validatedArgs,
    };
  }

  // ── 5. Sensitive tool for non-admin ──────────────────────────
  if (tool.sensitive && user.role !== 'admin') {
    return {
      decision: 'CONFIRM',
      reason: `Tool '${toolName}' requires admin approval for role '${user.role}'`,
      riskScore: Math.max(riskScore, 50),
      flags: [...flags, 'requires_approval'],
      tool,
      validatedArgs,
    };
  }

  // ── 6. Medium-risk content — also require CONFIRM ────────────
  if (riskScore >= CONFIRM_SCORE_THRESHOLD) {
    return {
      decision: 'CONFIRM',
      reason: `Elevated risk detected [${flags.join(', ')}] — admin approval required`,
      riskScore,
      flags,
      tool,
      validatedArgs,
    };
  }

  // ── 7. Default: ALLOW ────────────────────────────────────────
  return {
    decision: 'ALLOW',
    reason: 'Request passed all security checks',
    riskScore,
    flags,
    tool,
    validatedArgs,
  };
}
