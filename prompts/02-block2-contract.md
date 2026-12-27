# Prompt 02: Block 2 data contract (paste into Kiro)

Written by Claude, Dec 20 2026. Paste everything below the line into a fresh Kiro session.

---

Block 2 for **Calliope Clew**. Read `AGENTS.md`, `docs/current-block.md`, `docs/prd.md` (v0.7, G4 and G11), `KIRO-NOTES.md` (Block 1 results), and the steering files. They are binding.

**Tier: Working. Exact pinning starts now. No screens, no Nova routes, no deploys, nothing under `design/`.**

My standing rule: don't add steps for me. If you can run it, you run it. I only click a browser or Windows prompt.

## Step 1: read-only pre-check (one reply, then wait)
1. Start Docker Desktop yourself and confirm `docker info` works. Then say whether `aws amplifygen3 local init` and `local run` work at the repo root (dry run if possible, no files kept yet).
2. List the files the Amplify skill would generate at the root, so I can add them to the allowlist.
3. Your plan for the shapes in PRD G4 (including `UsageCounter`), as SQL tables and as the shapes the code will use. Note indexes on `ownerId` and foreign keys, and how row-level security limits each table to its owner (the S2 pattern).
4. Your plan for the normal fixture (the sample speaker, Dana Okafor, matching the mockup's content) and every item on the PRD G4 ugly fixture list.
5. Your plan for the two hooks (block scope at session start, Job-line check after a task) and CI (ESLint correctness rules only, version pinned, plus a test that fails when a code file has no `// Job:` line).
6. Anything that conflicts or looks wrong.
7. Your own numbered suggestions.

## Step 2: after I approve
Write `.kiro/specs/2-contract/requirements.md`, then `design.md`, then `tasks.md`, stopping for my approval after each.

## Rules for this block
- First commit deletes `spikes/`. Write `server/verify.js` later from the PRD, not by copying the spike.
- Do not edit `docs/DECISIONS.md` or `docs/prd.md` (Claude keeps those). Put any decision you need in your recap and Claude records it.
- Fixtures hold invented content only.
- Prove the fixture validation and the Job-line test each fail once on purpose, then pass.
- Files you may touch: the allowlist in `docs/current-block.md`. DO NOT refactor other code.
- You never see, type or commit a secret.
- Commit on a branch `block-2-contract`, push, and open a PR when the reviewer agent says PASS. Delete the branch after merge.

End every reply with a short recap for Claude, then "Suggestions and feedback".
