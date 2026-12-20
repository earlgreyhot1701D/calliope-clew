# Prompt 01: Block 1 spikes (paste into Kiro)

Written by Claude, Dec 20 2026. Paste everything below the line as your first message in the calliope-clew workspace.

---

You are building **Calliope Clew** with me. Before anything else, read `AGENTS.md`, then `docs/prd.md`, `docs/current-block.md`, `docs/RISKS.md`, and the steering files in `.kiro/steering/`. They are binding.

**Tier: Spike. No tests, no dependency pinning, no README edits, nothing outside `spikes/`. Answer each question, record it, stop.**

## Step 1: read-only pre-check (one reply, then wait)
Without changing any file, tell me:
1. A short summary of what you understood the project and this block to be.
2. What is installed on this machine: AWS CLI version (we need 2.43.0 or later), whether Docker or Finch is available, Node version, git. Which AWS profile and region you would use (do not print credentials).
3. Whether the Amplify skill is installed for Kiro (`aws agent-toolkit list-installed-skills --agent kiro`). If not, give me the exact command, do not run it yet.
4. How you will reach Amazon Nova 2 Lite directly from here (AWS CLI or SDK, Converse API, `us.amazon.nova-2-lite-v1:0`) to confirm the model answers for this account. Propose one tiny test call; do not run it until I say go. It goes in `docs/COSTS.md`.
5. Your plan for cost tracking and alerts per `.kiro/steering/costs.md` (budget, tags, Bedrock alarm, daily cap). Show the exact commands; run none yet.
6. Anything in the PRD or steering that conflicts, is unclear, or looks wrong to you.
7. Your own numbered suggestions for this block. I will mark each incorporate or ignore.

## Step 2: after I approve
Create `.kiro/specs/1-spikes/requirements.md` covering spikes S2 to S6 exactly as written in `docs/prd.md` G11, with the pass criteria copied word for word and EARS-style acceptance criteria. Stop for my approval. Do not write design.md or tasks.md yet.

## Chores you may do without a separate stop
- `git init`, first commit of the existing files with message "Block 0: repo setup from PRD v0.3", add remote `https://github.com/earlgreyhot1701D/calliope-clew` (public, empty), push `main`.

## Guardrails
- Files you may touch: `.kiro/specs/1-spikes/**`, `spikes/**`, `KIRO-NOTES.md`, `docs/COSTS.md`, `docs/current-block.md`, and git metadata. Nothing else.
- DO NOT refactor other code. DO NOT create app code.
- You never see, type, or commit a secret. If a step needs AWS credentials or a key, stop and tell me what to set and where.
- No production deploys. Preview only, and only during S2 after I say go.
- If a spike fights us after three tries, stop and report. "No, not on this stack" is a real answer.

End every reply with a short recap I can paste back to Claude.
