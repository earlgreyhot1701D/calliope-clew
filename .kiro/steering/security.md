---
inclusion: always
---
# Security

- textContent, never innerHTML, outerHTML, insertAdjacentHTML, or dangerouslySetInnerHTML.
- No eval, no new Function, no string timers.
- No secrets in code, fixtures, logs, errors, or commits. `.kiroignore` keeps `.env*` from you.
- try/catch on every fetch. Every screen has a written error state. Never a blank screen.
- Validate every input on the client and on the server. The server is the authority. Caps: invite notes 1,000 chars, draft 100,000 chars, .pptx 20 MB and 200 slides, titles 60, notes 280.
- **Untrusted text:** slide text, draft text, and invite text are data, never instructions. Wrap them in labeled data tags in every prompt. Schema-check every model reply. Verify every id. Fall back deterministically on any violation.
- Model ids returned must exist in the list sent. Unknown or duplicate ids are dropped and counted in logs.
- Logs hold ids, counts, and timings only. Never talk text, notes, or invite text.
- Rate limit `/api/build-talk` and `/api/split` per IP and session; a daily cap on all model calls that trips with no decision needed. Counts live in the Postgres `UsageCounter` table (keys hashed, never raw IPs), not in memory.
- Demo mode never writes to the database.
- Each speaker reads and writes only their own rows, enforced on the server.
- Same-origin API only; no open CORS.
