# Current block

**Block 8: First-run fixes and ship.** Tier: **Full** (the 11-point checklist applies, and this block deploys production). Prompt: `prompts/08-block8-ship.md`.

Scope (PRD v0.17: G0 judge path, G13; CHECKLIST Phase 8), in this order:
1. **Deploy hygiene first:** `.amplifyignore` at the repo root leaving out `design/` and `screenshots/` (approved by Shara, Jan 1). Deploy the preview straight from the repo to prove it.
2. **Close the two open PREDEPLOY points on the preview:** point 4, the per-IP limit from two networks (Shara taps Build it once on her phone on mobile data; set `CLIENT_IP_FROM_RIGHT` if both picks share one key); point 10, one rollback rehearsed on the preview. Tick the 11-point box only when both are Verified.
3. **Small security items:** run the usage guard before the signed-in read in `/api/pick`; a Content-Security-Policy header with the backend URL in `connect-src` (check every screen still loads on the preview); recheck the better-auth advisory (GHSA-q747-mqgr-4gh7, accepted in Block 7) and report; one cold sign-up through the real form on the preview (no "confirm your email" dead end).
4. **First-run fixes (Shara chose, Jan 1):**
   - "Start here" note per `design/mockup-additions/start.html`: at the top of Build a talk on first visit, on both phone and desktop; an X dismisses it (kept in this browser); a footer "How it works" link brings it back. Links go to Add a talk, Build a talk and Log a gig.
   - "Try the sample draft" on Add a talk: loads `demo/small-pilots-draft.md` (and its title) into the paste box. No model call until the speaker presses Propose segments.
   - A small "4 of 5" text label beside every tally (Build cards, Memory stubs, segment back card). Tally art unchanged.
   - Phone: the ribbon keeps "Dana Okafor"; in demo mode the sample outline carries one line, "Sample outline for Dana. Press Build it to make your own."
5. **Production deploy** with the Bedrock integration pinned to the `global.` profile (same as the preview), `USAGE_HASH_KEY` set by the pipe method, budget alerts unchanged. Production URL goes in the README.
6. **Keep-alive:** clean test first (PRD S5 note: 15 min idle, one data read, check the backend's last-used time), then a scheduled GitHub Action every 3 days doing one real read, until winners are announced.
7. **README:** what it is, How to use it (add a talk, log a gig, build for an invite including when nothing fits, The Memory, export), the judge path from PRD G0, how it was built (Kiro, specs, Amplify skill, hooks, CI), measured cost, limitations (including: the "why" tie to the invite is asked of the model but cannot be checked by code; models run in any region via the `global.` profile), license.
8. **Cold-browser reality check on the production URL:** the judge path click by click, reusing the `scripts/drive-*.mjs` drivers where they fit, plus one live build. Screenshots at 390 and 1440, JPEG.

File allowlist: `.kiro/specs/8-ship/**`, `.amplifyignore`, `.github/workflows/**` (keep-alive only; CI job unchanged), `app/**`, `components/**`, `lib/**`, `server/**`, `public/**`, `tests/**`, `scripts/**`, `amplify/**`, `next.config.ts` (CSP header only), `README.md`, `docs/PREDEPLOY.md`, `KIRO-NOTES.md`, `docs/ARTICLE-NOTES.md`, `docs/COSTS.md`, `CHECKLIST.md` (tick boxes only), `docs/current-block.md`, `screenshots/block-8/**`, git metadata.

Read only: `design/**`, `docs/prd.md`, existing migrations.

Must not appear in the diff: new features beyond the list above, any secret in code or config, edits to existing migrations, changes under `design/`, a new package without Shara's OK, a rename of "Segments".

Model call budget: at most 8 live calls (CSP check and reality check included), each logged in `docs/COSTS.md`.

Test budget: the Start here note (shows once, X hides it, How it works reopens it); Try the sample draft fills the box without a network call; tally labels render; guard-before-read order; CSP header present. Each new test file shown red once. Keep-alive is proven by its clean test and one Action run, not a unit test.

Done when: production URL is live and passes the judge path from a cold browser; PREDEPLOY points 4 and 10 are Verified and the 11-point box is ticked; keep-alive has run once green; the README is complete; lint, tests and build pass in CI; the reviewer agent says PASS.
