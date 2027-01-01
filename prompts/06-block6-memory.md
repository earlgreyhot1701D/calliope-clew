# Prompt 06: Block 6 The Memory (paste into Kiro)

Written by Claude, Jan 1 2027. Paste everything below the line into a **fresh** Kiro chat.

---

Block 6 for **Calliope Clew**. Read `AGENTS.md`, `docs/current-block.md` (quote its first bold line in your first reply), `docs/prd.md` v0.15 (G2 MUST 4, 5, 6, 10, 19, 20; G4 shapes incl. `replaces_segment_id`; G5 M2; G11 row 6), `design/mock-to-build-map.md` (The Memory, Segment and Log a gig rows), `design/mockup-additions/gig.html`, and the Block 4 and 5 notes in `KIRO-NOTES.md`.

**Tier: Working. Step 1 is the gap fix in `current-block.md`. Duplicate the approved gig screen like for like. Demo saves stay in the browser. No sign-in, no deploys, no new dependency.**

My standing rule: don't add steps for me. If you can run it, you run it. I only click a browser or Windows prompt. Run `aws amplifygen3 local run` in the background if you need the local database (it holds the shell).

## Step 1: read-only pre-check (one reply, then wait)
1. The gap fix: exactly what changes in the verifier and the test from golden run 2.
2. How Log a gig, "How did it go?", the nudge and sources fit `gig.html` and the Block 3 screens. How the nudge knows an outline's date.
3. The contract and migration changes (`Gig.outlineId`, anything for the date or `replaces_segment_id`), kept to what the PRD names.
4. How ratings flow into tallies and the picker, and how tallies carry across versions.
5. Swap, and the date filter fix.
6. Anything that conflicts, then your own numbered suggestions.

## Step 2: after I approve
Write `.kiro/specs/6-memory/requirements.md`, then `design.md`, stopping for my approval after each. Then write `tasks.md` and build all the way through, one commit per step. Draft PR once CI is needed. Stop only at a blocker or when the PR is ready with screenshots and the golden run recorded.

## Rules for this block
- Branch `block-6-memory`. Delete it after merge.
- Live calls: at most 12, each logged in `docs/COSTS.md`.
- All user text is untrusted. Render it as React text; no `dangerouslySetInnerHTML`, no `innerHTML`. Only https URLs become links.
- Do not edit `docs/prd.md`, `docs/DECISIONS.md` or anything under `design/`, and never edit an existing migration. Put decisions in your recap; Claude records them.
- Files you may touch: the allowlist in `docs/current-block.md`. DO NOT refactor other code.
- You never see, type or commit a secret.
- Add dated bullets to `docs/ARTICLE-NOTES.md` when something surprises you, breaks, costs money or changes the plan. Tick `CHECKLIST.md` boxes only when verified.

End every reply with a detailed recap for Claude (what ran, what came back, versions and hashes, what is unverified, what waits on me), then "Suggestions and feedback".
