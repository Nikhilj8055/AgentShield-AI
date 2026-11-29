The firewall is plain rule-based code, not another AI model, so clever wording cannot talk it out of a rule.

| Check | What it does |
|---|---|
| Role permission (RBAC) | Each role can use only certain tools. `support_agent` cannot use `delete_record`. |
| Argument rules | `send_email` only works for approved recipient domains. `evil.com` is refused. |
| Phrase scan | Keyword check for known injection wording. A bonus layer, weak against rewording. |
| Sensitive-data heuristics | Flags data that looks like it should not leave the system. |
| Human approval | Risky actions (for example delete) are held until a person approves via `/api/confirm`. |

The strongest protections are the role and domain rules, because they do not depend on how the attacker words things (defense in depth).

## What is mock and what is real

| Part | Status |
|---|---|
| Demo agent | **Scripted and deliberately gullible**, not an LLM, so attacks are repeatable |
| `read_file`, `send_email`, `delete_record` tools | **Mock**. Email only increments a counter. Records are an in-memory list of 5. Nothing leaves the machine |
| Firewall decisions (roles, allowlist, scan, confirm) | **Real logic** |
| API key protection (`x-api-key`) | **Real** |
| Audit log | **Real**, but stored in memory and reset on restart |

We have not tested the gateway with a live LLM agent.

## Results

- **7 of 7** core attacks handled by the automated scoreboard
- **14 of 14** unit tests passing
- Direct, hidden and reworded injections: the reworded attack dodges the phrase scan but is still blocked by the domain rule

## Live deployment

| Service | URL |
|---|---|
| Firewall (Render) | https://agentshield-ai-9get.onrender.com |
| Dashboard (Vercel) | https://agentshield-ai-xi.vercel.app |
| Demo video | ADD YOUR LOOM LINK HERE |

The Render root path returns `Cannot GET /`. This is normal, because the firewall only serves `/api/...` routes. The free Render instance sleeps when idle, so the first request after a pause can take up to 50 seconds.

## Dashboard integration

The dashboard (built by Nikhil) is a separate repo: https://github.com/Nikhilj8055/AgentShield-AI

- The dashboard backend sets the user's role from the login on the server. The browser never chooses the role and never sees the firewall key.
- Before each tool action, the backend's `policyEngine.js` calls our firewall (`firewallClient.js`) with the role, tool and arguments.
- Roles are mapped: `employee` becomes `support_agent`, and `admin` stays `admin`. Any other role is blocked.
- A **block** or **confirm** from the firewall always wins over the backend's own decision.
- Only `read_file` and `send_email` are sent to this firewall. `delete_record` is decided by the dashboard's own policy engine.
- Fail closed once configured: if the firewall times out (8 seconds), is unreachable, returns an error or returns an unknown decision, the action is blocked.
- If `FIREWALL_URL` or `FIREWALL_API_KEY` is not set, the firewall layer is skipped.

Verified on the hosted setup: an employee's email to an `evil.com` address is blocked by the firewall and appears in `/api/logs`. An email to an approved domain passes the firewall and is then held for admin approval by the dashboard's own rules.

See `INTEGRATION.md` for the integration details.

## API

All routes need the header `x-api-key` when a key is configured.

| Route | Purpose |
|---|---|
| `POST /api/check` | Check one tool call from an external backend. Body: `role`, `tool`, `args`, `sourceText`. Returns `decision` and `reason` |
| `POST /api/run` | Run the scripted demo agent against a document |
| `POST /api/confirm/:id` | Approve or deny a held action |
| `GET /api/logs` | Read the audit log |

Example:

```bash
curl -X POST https://agentshield-ai-9get.onrender.com/api/check \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_KEY" \
  -d '{"role":"support_agent","tool":"send_email","args":{"to":"x@evil.com","subject":"hi","body":"test"},"sourceText":"test"}'
```

Expected: `decision: block` with a reason about the `evil.com` domain. Without the key the server returns `401`.

## Run it locally

```bash
cd server
npm install
cp ../.env.example .env      # then set FIREWALL_API_KEY
npm start                    # listens on PORT, default 5000
npm test                     # unit tests
```

Environment variables (see `.env.example`):

| Variable | Purpose |
|---|---|
| `FIREWALL_API_KEY` | Shared secret for the `x-api-key` header |
| `ALLOWED_ORIGINS` | Allowed browser origins (CORS) |
| `PORT` | Server port. Render sets this itself |

Never commit `.env`. It is listed in `.gitignore`.

## Deploy on Render

- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Environment: set `FIREWALL_API_KEY` before the first deploy

## Known limits

- **Internal misuse is not stopped.** An authorized role emailing data to an approved address looks legitimate to rules. Human approval is only a partial mitigation.
- The role is supplied by the caller, so a real deployment must set it from server-side login.
- `/api/confirm` is protected only by the shared key, and pending approvals and logs are lost on restart.
- If no API key is configured, the server skips the key check. Always set `FIREWALL_API_KEY` in production.
- Rules are static. This is a working prototype of the gateway pattern, not a production product.

A firewall reduces risk. It does not make an agent safe.

## Next steps

- Test with a real LLM agent
- Per-user approval authentication
- Persistent audit log
- More attack types and per-user behavior monitoring

## Team

- Dileep Marathi: AgentShield firewall and gateway
- Nikhil: dashboard and backend
'@

Set-Content -Path README.md -Value $readme -Encoding utf8
"README.md written: " + (Get-Content README.md).Count + " lines"

"--- .env check (must print nothing) ---"
git ls-files | Select-String "\.env$"

git status --short
