# Prompt 04: Block 4 Add a talk (paste into Kiro)

Written by Claude, Jan 1 2027. Paste everything below the line into a **fresh** Kiro chat.

---

Block 4 for **Calliope Clew**. Read `AGENTS.md`, `docs/current-block.md` (quote its first bold line from the SessionStart hook in your first reply), `docs/prd.md` v0.11 (G2 MUST 1 to 3 and 21, G5 M1, G6, G9, G11), `design/mock-to-build-map.md` (Add a talk and What changed sections), `design/mockup-additions/add.html` and `diff.html`, and the Block 1 S4 and Block 3 notes in `KIRO-NOTES.md`.

**Tier: Working, plus the floor for the first model route in `current-block.md`. Duplicate the approved mockup additions like for like. Demo saves stay in the browser. No database saves, no sign-in, no deploys.**

My standing rule: don't add steps for me. If you can run it, you run it. I only click a browser or Windows prompt.

## Step 1: read-only pre-check (one reply, then wait)
1. Confirm `global.amazon.nova-2-lite-v1:0` is still active and not deprecated (AWS docs or `aws bedrock` CLI), with the date you checked.
2. How the .pptx reader unzips and parses in the browser with built-ins only (for example `DecompressionStream`), and how you'll make the sample deck for `demo/` and the binary ugly case without a new dependency.
3. How `/api/split` reaches Nova from the server using the machine's existing AWS profile. If it needs `@aws-sdk/client-bedrock-runtime`, name the version (newest at least 14 days old) and ask for my OK.
4. The M1 prompt shape: data tags, the "content, not instructions" line, ids in, ids and titles out. How the verifier and the fallback work, and where the "we used the simple split" message shows.
5. Where demo saves live in the browser, and how the confirm step, versions, What changed and the backfill rows fit the mockup.
6. Carry-ins: add one invented source to `seg-001` in `demo/dana-okafor.json` (re-run the fixture tests); change any "later block" panel text for controls that go live now; save screenshots smaller than Block 3's.
7. Anything that conflicts or looks wrong, then your own numbered suggestions.

## Step 2: after I approve
Write `.kiro/specs/4-add-talk/requirements.md`, then `design.md`, then `tasks.md`, stopping for my approval after each. Then build task by task, one commit per step. Open a draft PR as soon as CI is first needed. Stop only at a blocker or when the PR is ready with the screenshots.

## Rules for this block
- Branch `block-4-add-talk`. Delete it after merge.
- Live M1 calls: at most 20, each logged in `docs/COSTS.md`. Tests use recorded replies only.
- The model never writes segment text. Code slices it from stored paragraphs by id.
- All source text is untrusted. Render it as React text; no `dangerouslySetInnerHTML`, no `innerHTML`.
- Do not edit `docs/prd.md`, `docs/DECISIONS.md`, `contract/*.js` or anything under `design/` or `migrations/`. Put decisions in your recap; Claude records them.
- Files you may touch: the allowlist in `docs/current-block.md`. DO NOT refactor other code.
- You never see, type or commit a secret.
- Add dated bullets to `docs/ARTICLE-NOTES.md` when something surprises you, breaks, costs money or changes the plan. Tick `CHECKLIST.md` boxes only when verified.

End every reply with a detailed recap for Claude (what ran, what came back, versions and hashes, what is unverified, what waits on me), then "Suggestions and feedback".
