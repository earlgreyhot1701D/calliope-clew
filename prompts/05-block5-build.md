# Prompt 05: Block 5 Build a talk (paste into Kiro)

Written by Claude, Jan 1 2027. Paste everything below the line into a **fresh** Kiro chat.

---

Block 5 for **Calliope Clew**. Read `AGENTS.md`, `docs/current-block.md` (quote its first bold line from the SessionStart hook in your first reply), `docs/prd.md` v0.13 (G2 MUST 6, 7, 8, 17, 18; G4 caps and "live"; G5 M2 and the golden set; G11 row 5), `design/mock-to-build-map.md` (Build a talk rows), `design/mockup-additions/invite.html`, the Block 1 S4 notes and the Block 4 notes in `KIRO-NOTES.md`, and the Block 4 code in `server/` (reuse `nova.js` and the call counter).

**Tier: Full for the picker's logic, with the model-route floor in `current-block.md`. Duplicate the approved invite screen like for like. Demo saves stay in the browser. No sign-in, no database saves, no deploys, no new dependency.**

My standing rule: don't add steps for me. If you can run it, you run it. I only click a browser or Windows prompt.

## Step 1: read-only pre-check (one reply, then wait)
1. The M2 prompt shape (short labels, data tags, the "content, not instructions" line) and the reply shape.
2. How the verifier, fit and trim, gaps and the fallback order work, and how they show on screen (pencil sum shortfall, gap cards, "New" labels, the fallback tape).
3. How the invite editor, "Only from", Save this outline and Copy as script fit `invite.html` and the Block 3 Build screen.
4. The 6 golden invites you propose (one must fit nothing, one must carry an injection line) and how the on-demand script records results.
5. Anything in the PRD that conflicts (for example the fallback rule versus MUST 18), then your own numbered suggestions.

## Step 2: after I approve
Write `.kiro/specs/5-build/requirements.md`, then `design.md`, stopping for my approval after each. Then write `tasks.md` and build all the way through, one commit per step. Open a draft PR once CI is needed. Stop only at a blocker or when the PR is ready with the screenshots and a recorded golden-set run.

## Rules for this block
- Branch `block-5-build`. Delete it after merge.
- Live calls: at most 30, each logged in `docs/COSTS.md`. Tests use recorded replies only.
- The model never writes segment text, minutes or the sum. Code does.
- All segment and invite text is untrusted. Render it as React text; no `dangerouslySetInnerHTML`, no `innerHTML`.
- Do not edit `docs/prd.md`, `docs/DECISIONS.md`, `contract/*.js` or anything under `design/` or `migrations/`. Put decisions in your recap; Claude records them.
- Files you may touch: the allowlist in `docs/current-block.md`. DO NOT refactor other code.
- You never see, type or commit a secret.
- Add dated bullets to `docs/ARTICLE-NOTES.md` when something surprises you, breaks, costs money or changes the plan. Tick `CHECKLIST.md` boxes only when verified.

End every reply with a detailed recap for Claude (what ran, what came back, versions and hashes, what is unverified, what waits on me), then "Suggestions and feedback".
