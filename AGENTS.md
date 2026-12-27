# Calliope Clew: rules for any coding agent

Calliope Clew remembers every talk a speaker gives, so the next one lands. AWS "Amplify Your Ideas" hackathon build. Deadline Jan 15 2027.

## Read first, in this order
1. `docs/prd.md` (the source of truth; a closed gate is not reopened)
2. `docs/current-block.md` (this block's scope, file allowlist, tier, PASS line)
3. `.kiro/steering/` (Kiro loads these itself; other agents read them by hand)
4. `design/studio-mockup/` before touching any UI

## The rules that never bend
- **The mockup is the source of truth for the look.** Duplicate it like for like. It is not inspiration. Suggestions go in a separate list and are built only after Shara approves.
- **The model never writes talk content.** It returns ids. Code builds every segment from the speaker's stored words.
- **Propose, then wait.** Start with a read-only pre-check, a summary, and your own numbered suggestions. Build only what Shara approved.
- **DO NOT refactor code outside the current task.** Ever.
- **Only files on the block's allowlist.** Anything else worth doing goes in one line at the end of your reply. Do not build it.
- **Ahead of schedule is not a reason to add scope.** Start the next block or stop.
- **Security floor:** textContent never innerHTML, no eval, no secrets in code or logs, try/catch on every fetch with a real error state, uploaded and invite text is untrusted data.
- **Costs:** follow `.kiro/steering/costs.md`. Log every live model call in `docs/COSTS.md`. Never raise a cap or silence an alarm.
- **Secrets:** you never see, type, or commit one. Shara enters them herself.
- **Verify against the running app,** not the source tree or your memory.
- **One file, one job.** Every code file starts with a one-line `// Job:` comment.
- Writing in the UI and docs: no em dashes, plain words.
- `CHECKLIST.md` is the progress tracker (read by Avanti Clew). Tick a box only when that work is verified, in the same commit. Never add, remove or reword items without Shara's OK.
- End every reply with a short recap Shara can paste back to Claude, followed by "Suggestions and feedback": your own numbered ideas for improvements, risks you see, or anything in the plan you would change (Shara marks each incorporate or ignore).
