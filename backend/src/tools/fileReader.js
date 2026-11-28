// src/tools/fileReader.js
// Mock File Reader — simulates reading files from an in-memory filesystem.
// In a real system this would talk to S3, GCS, or a database.
// NEVER reads from the actual OS filesystem (no fs.readFile calls).

const MOCK_FILESYSTEM = {
  'reports/q3-summary.txt': 'Q3 Revenue: $2.4M. Expenses: $1.8M. Net: $600K.',
  'reports/q4-forecast.txt': 'Q4 Forecast: $2.8M revenue projected.',
  'docs/onboarding.md': '# Onboarding Guide\nWelcome to AgentShield AI...',
  'docs/api-reference.md': '# API Reference\nBase URL: https://api.agentshield.app',
  'config/settings.json': '{"theme":"dark","notifications":true,"language":"en"}',
  'sensitive/payroll.csv': 'CONFIDENTIAL — Employee payroll data',
  'sensitive/secrets.env': 'CONFIDENTIAL — Internal credentials',
};

// Files that require admin role regardless of tool permissions
const RESTRICTED_PATHS = ['sensitive/payroll.csv', 'sensitive/secrets.env'];

/**
 * @param {object} args  - { path: string }
 * @param {object} user  - { id, email, role }
 * @returns {object}     - { content, path, size, readAt }
 */
export async function fileReaderTool(args, user) {
  const { path } = args;

  // Extra path traversal guard
  if (path.includes('..') || path.startsWith('/')) {
    throw Object.assign(new Error('Path traversal attempt detected'), { statusCode: 400 });
  }

  // Restricted file: only admins
  if (RESTRICTED_PATHS.includes(path) && user.role !== 'admin') {
    throw Object.assign(
      new Error(`Access denied: '${path}' requires admin role`),
      { statusCode: 403 }
    );
  }

  const content = MOCK_FILESYSTEM[path];
  if (content === undefined) {
    throw Object.assign(new Error(`File not found: ${path}`), { statusCode: 404 });
  }

  return {
    path,
    content,
    size: Buffer.byteLength(content, 'utf8'),
    readAt: new Date().toISOString(),
    readBy: user.email,
  };
}
