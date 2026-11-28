// src/tools/registry.js
// Central registry of all available tools.
// Every tool entry defines: name, description, schema (Zod), executor, and
// the minimum role required to use it.
// The gateway enforces these constraints — tools cannot be called directly.

import { z } from 'zod';
import { fileReaderTool } from './fileReader.js';
import { emailSenderTool } from './emailSender.js';

/**
 * Tool registry definition.
 * Fields:
 *   name        — unique identifier used in API requests
 *   description — human-readable purpose
 *   allowedRoles — roles that may invoke the tool at all
 *   schema      — Zod schema that validates tool arguments
 *   executor    — async function(args, user) => result
 *   sensitive   — if true, requires CONFIRM decision for employees
 */
export const TOOL_REGISTRY = {
  read_file: {
    name: 'read_file',
    description: 'Read the contents of a file from the mock filesystem',
    allowedRoles: ['admin', 'employee'],
    schema: z.object({
      path: z
        .string()
        .min(1)
        .max(500)
        .regex(/^[a-zA-Z0-9_\-/. ]+$/, 'Path contains invalid characters'),
    }),
    executor: fileReaderTool,
    sensitive: false,
  },

  send_email: {
    name: 'send_email',
    description: 'Send an email to a recipient (mock)',
    allowedRoles: ['admin', 'employee'],
    schema: z.object({
      to: z.string().email('Recipient must be a valid email'),
      subject: z.string().min(1).max(200),
      body: z.string().min(1).max(5000),
    }),
    executor: emailSenderTool,
    sensitive: true, // employees need admin approval
  },

  read_sensitive_file: {
    name: 'read_sensitive_file',
    description: 'Read a sensitive/confidential file — admin only',
    allowedRoles: ['admin'],
    schema: z.object({
      path: z.string().min(1).max(500),
    }),
    executor: fileReaderTool,
    sensitive: false,
  },
};

/**
 * Look up a tool by name. Returns null if not found.
 */
export function getTool(name) {
  return TOOL_REGISTRY[name] ?? null;
}

/**
 * Returns the list of tool names visible to a given role.
 */
export function listToolsForRole(role) {
  return Object.values(TOOL_REGISTRY)
    .filter((t) => t.allowedRoles.includes(role))
    .map(({ name, description, allowedRoles, sensitive }) => ({
      name,
      description,
      allowedRoles,
      sensitive,
    }));
}
