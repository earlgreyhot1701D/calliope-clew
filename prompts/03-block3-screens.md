# Prompt 03: Block 3 corkboard screens (paste into Kiro)

Written by Claude, Dec 31 2026. Paste everything below the line into a **fresh** Kiro chat.

---

Block 3 for **Calliope Clew**. Read `AGENTS.md`, `docs/current-block.md` (the SessionStart hook should have printed it: quote its first heading in your first reply), `docs/prd.md` v0.11 (G2, G8, G11), `design/mock-to-build-map.md`, `.kiro/steering/ui-fidelity.md`, and the Block 2 notes in `KIRO-NOTES.md`.

**Tier: Working. The mockup is the source of truth: duplicate `design/studio-mockup/` like for like, not "in the spirit of". Content comes from `demo/dana-okafor.json` and `demo/sample-invite.json`. No model calls, no saving, no deploys.**

My standing rule: don't add steps for me. If you can run it, you run it. I only click a browser or Windows prompt.

## Step 1: read-only pre-check (one reply, then wait)
1. Open `design/studio-mockup/CalliopeClewStudio.html` and the screens in `design/studio-mockup/Screens/`. List the components you'd build (one file, one job) and which map rows each covers.
2. How you'll bring in the fonts, cork and paper materials and colors from the mockup without editing `design/`.
3. How you'll take side-by-side screenshots at 390px and 1440px. If that needs Playwright, say which version (newest release at least 14 days old) and ask for my OK. Say whether the reviewer agent can get a shell to run commands; if not, you run them and give it the output.
4. How every later-block control shows the "Not built yet" panel, and the written empty state for the zero-talks ugly fixture.
5. Carry-over decisions, with your recommendation for each: `.gitattributes` `* text=auto eol=lf` (keep `design/** -text`), remove the unused `eslint-config-next` or use its React rules, the `globals` package, a CI step that fails if `AGENTS.md` changes, and `npm run build` in CI (already approved).
6. Anything that conflicts or looks wrong, including any map row you think is wrong.
7. Your own numbered suggestions.

## Step 2: after I approve
Write `.kiro/specs/3-screens/requirements.md`, then `design.md`, then `tasks.md`, stopping for my approval after each. Then build task by task. Open a draft PR as soon as CI is first needed. Stop when the PR is ready with the screenshots committed.

## Rules for this block
- Branch `block-3-screens`. Delete it after merge.
- Lists and text render as React text (escaped). No `dangerouslySetInnerHTML`, no `innerHTML`.
- Sort by stored dates only, never today's date (the fixture dates are fixed in 2026).
- README: make `CHECKLIST.md` and `docs/prd.md` real links in the Status line. Nothing else in the README.
- Do not edit `docs/prd.md`, `docs/DECISIONS.md` or anything under `design/`. Put decisions in your recap; Claude records them.
- Files you may touch: the allowlist in `docs/current-block.md`. DO NOT refactor other code.
- You never see, type or commit a secret.
- Add dated bullets to `docs/ARTICLE-NOTES.md` when something surprises you, breaks, costs money or changes the plan. Tick `CHECKLIST.md` boxes only when verified.

End every reply with a detailed recap for Claude (what ran, what came back, versions and hashes, what is unverified, what waits on me), then "Suggestions and feedback".
