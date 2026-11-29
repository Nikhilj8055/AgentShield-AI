// src/services/firewallClient.js
// Optional AgentShield firewall layer. Skipped when FIREWALL_URL or FIREWALL_API_KEY is unset.
// When configured, any failure blocks the request (fail closed).

const ROLE_MAP = { employee: 'support_agent', admin: 'admin' };
const FIREWALL_TOOLS = new Set(['read_file', 'send_email']);

export function firewallEnabled() {
  return Boolean(process.env.FIREWALL_URL && process.env.FIREWALL_API_KEY);
}

const block = (reason) => ({ decision: 'block', reason });

export async function askFirewall(user, toolName, args) {
  if (!firewallEnabled() || !FIREWALL_TOOLS.has(toolName)) return null;

  const role = ROLE_MAP[user.role];
  if (!role) return block(`No firewall role mapping for '${user.role}'`);

  try {
    const res = await fetch(`${process.env.FIREWALL_URL}/api/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.FIREWALL_API_KEY },
      body: JSON.stringify({ role, tool: toolName, args, sourceText: JSON.stringify(args) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return block(`Firewall unavailable (HTTP ${res.status}); blocked for safety`);
    const data = await res.json();
    if (!['allow', 'block', 'confirm'].includes(data.decision)) {
      return block('Firewall returned an unknown decision; blocked for safety');
    }
    return data;
  } catch {
    return block('Firewall unreachable; blocked for safety');
  }
}
