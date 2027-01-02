# Prompt 08: Block 8 First-run fixes and ship (paste into Kiro)

Written by Claude, Jan 2 2027. Paste everything below the line into a **fresh** Kiro chat.

---

Block 8 for **Calliope Clew**. Read `AGENTS.md`, `docs/current-block.md` (quote its first bold line in your first reply), `docs/prd.md` v0.17 (G0 judge path, G7, G9, G13, the v0.17 changelog line), `docs/PREDEPLOY.md`, the map status line and `design/mockup-additions/start.html` with its two screenshots, `.kiro/steering/security.md`, and the Block 7 notes in `KIRO-NOTES.md`.

**Tier: Full. This block deploys production. No secret ever in code, config or chat.**

My standing rule: don't add steps for me. If you can run it, you run it. I only click a browser or Windows prompt, and I'll tap Build it once on my phone for the IP check when you tell me. Run `aws amplifygen3 local run` in the background. Push and open the PR as two separate commands.

## Step 1: read-only pre-check (one reply, then wait)
1. `.amplifyignore`: exact contents, and how you'll prove a repo deploy now uploads.
2. PREDEPLOY points 4 and 10: the two-network IP test (what I do on my phone, what you read in the logs) and the rollback rehearsal on the preview.
3. The guard-before-read reorder, the CSP header (exact `connect-src` and what else it allows), the better-auth recheck, and the cold sign-up check.
4. The four first-run fixes against `start.html`: where each goes in the code, and the tests.
5. Production deploy steps (Bedrock integration with `--arn` for the `global.` profile, the secret pipe, the budget), and what you check right after.
6. Keep-alive: the clean test and the scheduled Action (schedule, what it reads, how a failure tells me).
7. README outline, including measured cost from `docs/COSTS.md` and the limitations in `docs/current-block.md`.
8. The cold-browser reality check on production: which driver scenarios you reuse.
9. Anything that conflicts, then your own numbered suggestions.

## Step 2: after I approve
Write `.kiro/specs/8-ship/requirements.md`, then `design.md`, stopping for my approval after each. Then write `tasks.md` and build through in the order of `docs/current-block.md`, one commit per step. Deploy production only after the fixes pass on the preview. Draft PR once CI is needed. Stop at a blocker, at the phone IP test, or when the PR is ready with screenshots and the production URL.

## Rules for this block
- Branch `block-8-ship`. Delete it after merge.
- Live model calls: at most 8, each logged in `docs/COSTS.md`.
- All user text is untrusted. React text only; no `dangerouslySetInnerHTML`, no `innerHTML`, no `eval`.
- On screen, in the README and in copy, say "slide file (.pptx)", never a product name.
- Do not edit `docs/prd.md`, `docs/DECISIONS.md`, anything under `design/`, or an existing migration. Put decisions in your recap; Claude records them.
- Files you may touch: the allowlist in `docs/current-block.md`. DO NOT refactor other code.
- You never see, type or commit a secret.
- Add dated bullets to `docs/ARTICLE-NOTES.md` when something surprises you, breaks, costs money or changes the plan. Tick `CHECKLIST.md` boxes only when verified.

End every reply with a detailed recap for Claude (what ran, what came back, versions and hashes, what is unverified, what waits on me), then "Suggestions and feedback".
