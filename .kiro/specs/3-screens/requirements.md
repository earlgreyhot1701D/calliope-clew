# Block 3 requirements: static corkboard screens from the mockup, against fixtures

Tier: **Working.** Disposition: promote (everything built here stays). Sources: `docs/prd.md` v0.11 (G2, G8, G11 row 3), `docs/current-block.md`, `design/mock-to-build-map.md` (APPROVED by Shara for the three screens, Dec 31), `.kiro/steering/ui-fidelity.md`, `a11y.md`, `security.md`, `structure.md`, `KIRO-NOTES.md` (Block 2), `prompts/03-block3-screens.md`. EARS style: WHEN / WHILE / IF ... THEN / WHERE; "the system" is Kiro working in this repo.

Done line (from `docs/current-block.md`): all three screens match their mock at 390px and 1440px in side-by-side screenshots committed under `screenshots/block-3/`, the carry-over fixes hold, lint, tests and `npm run build` pass in CI, and the reviewer agent says PASS.

Decisions from Shara (Dec 31) that this spec applies: Edge headless for screenshots, no Playwright, no new package; remove `eslint-config-next` and add nothing; the mock wins for decorative rotations and the 14px stub line; 7 gigs come from the data; the picker and pager cover all live segments grouped by talk, retired segments by URL only; hidden `h1`; no "5/5" text; mobile tabs kept; render test by compiling with `typescript`; at most five client files; cork check first; build order shell, Memory, Segment, Build.

## Block rules (apply to every requirement)

- B-1. The system shall touch only the allowlist in `docs/current-block.md`, and shall change nothing under `design/`, `contract/`, `demo/` or `migrations/`.
- B-2. The system shall not add model calls, API routes, the .pptx or draft readers, saving, sign-in, export logic or deploys, and shall add no test beyond the one render test (T-1) and its red run.
- B-3. The system shall work on branch `block-3-screens`. WHEN CI is first needed THEN it shall open a draft pull request, and shall mark it ready only after the reviewer agent says PASS. WHEN the PR is merged THEN the system shall delete the branch.
- B-4. The system shall not edit `docs/prd.md`, `docs/DECISIONS.md` or anything under `design/`. Decisions go in its recap for Claude.
- B-5. The system shall never see, type or commit a secret.
- B-6. WHEN a new dependency is needed THEN the system shall stop and ask Shara. The approved changes are only: remove `eslint-config-next`.
- B-7. Every code file shall start with a one-line Job comment (`// Job:` in JS, TS and TSX). CSS, JSON, SVG, fonts and images are not code files. `next-env.d.ts` and `design/` are exempt.
- B-8. The system shall pin exact versions and shall not raise a version without Shara's OK.
- B-9. WHEN a CHECKLIST.md item is verified THEN the system shall tick its box in the same commit as the work, and shall not add, remove or reword items.
- B-10. WHEN something surprises the system, breaks, costs money or changes the plan THEN it shall add a dated bullet to `docs/ARTICLE-NOTES.md` in the same commit.
- B-11. The system shall make no live model call in this block.
- B-12. Every new guard (the render test, the CI steps) shall be shown failing once on purpose, then restored and shown passing. The red run is recorded in `KIRO-NOTES.md`.
- B-13. The system shall run one long shell command at a time and read results from a file when console output is dropped.
- B-14. Every reply shall end with a detailed recap for Claude (what ran, what came back, versions and hashes, what is unverified, what waits on Shara), then "Suggestions and feedback".
- B-15. The system shall list improvement ideas separately, numbered, and build none until Shara approves.
- B-16. Dates shall be sorted and shown from stored values only. The system shall never call `new Date()` or `Date.now()` in screen code (the fixture dates are fixed in 2026).

## R1. Shell, fonts, materials and cork

PRD G8. Map: "Every screen".

- R1.1. The system shall copy the Caveat, Courier Prime Regular and Bold, and Kalam Regular and Bold font files and their three OFL text files from `design/studio-mockup/Type/` into `public/fonts/`, and shall declare them with `@font-face` in `app/globals.css`.
- R1.2. The system shall copy the twelve SVGs in `design/studio-mockup/Materials/` (brass, check, clip, curl, four, grain, line, mask, redpin, rope, stripe, tally) into `public/materials/` unchanged, and shall reference them from CSS by URL.
- R1.3. The system shall port the mockup's `<style>` rules into `app/globals.css` with the same selectors and values. The only edits allowed are the asset URLs, and the carry-over fixes in R9.
- R1.4. WHEN the cork check runs THEN the system shall compare `Materials/Cork.png` with the mockup's canvas tile first, before any screen work. IF they match (same look at 390px and 1440px) THEN the body background shall use `Cork.png` and the same radial gradient. IF not THEN the system shall stop and report before porting the canvas code.
- R1.5. The shell (header with wordmark, motto tape hidden under 1180px, nav tape, demo ribbon; footer tape) shall render on every screen, with the current page marked by the pencil underline (`aria-current`).
- R1.6. The nav shall read: Build a talk, The Memory, Segments, Add a talk. WHEN the screen is 850px or narrower THEN the hamburger shall open and close the nav and set `aria-expanded`.
- R1.7. The demo ribbon shall read "Demo mode, sample speaker" and "Dana Okafor", taken from the fixture owner.
- R1.8. The footer tape shall hold "Export my data" (opens the "Not built yet" panel), "Sign in" (opens the panel) and "About" (a link to `https://clewlabs.org`, `rel="noopener"`).

## R2. Routes and data

PRD G2, G4. Map: all "data" rows.

- R2.1. The system shall build three pages: `/` (Build a talk), `/memory` and `/segments/[id]`. `/segments` shall go to the first live segment.
- R2.2. The pages shall read `demo/dana-okafor.json` and `demo/sample-invite.json`, run them through `validateExportFile` and `validateInvite` from `contract/`, and render only data that passed. IF validation returns errors THEN the page shall show a written error state, never a blank screen.
- R2.3. WHEN an export has no `segments` THEN every page shall show its written empty state (R8).
- R2.4. Pure view helpers shall live in `lib/ui/` (tally from an average, date formatting, gig sorting, view models) with no DOM and no network.
- R2.5. The pages shall be static. `npm run build` shall list each as static or as generated by `generateStaticParams`.
- R2.6. Gigs shall sort newest first by the stored `date` string, with the gig id as tie-break. Dates shall display like the mock ("Nov 12") from the stored value, with no time zone shift.

## R3. Build a talk screen

Map: "Build a talk". Mock: `Desktop_build.png`, `Mobile_build.png`.

- R3.1. The yellow sticky note shall show the invite event, audience, time of day and minutes from `sample-invite.json`, read-only.
- R3.2. The minutes card shall show "23 of 25 min", the hatched bar at 92% and "2 min remaining", computed from the outline picks and the invite minutes.
- R3.3. The gap card shall show the stored gap topic ("Giving feedback" as "Nothing on giving feedback yet."), dashed, announced as "Gap: nothing on giving feedback yet." It shall hide when there are no gaps. It shall carry an "Add a segment" button that opens the panel.
- R3.4. The "Your outline" tape shall sit above the cards. Each card shall show its number, the segment title, the tally mark, the minutes, and "Why this one" text from the stored pick, with the tape and pin variations of the mock. The card text shall come from stored segments, never from any other source.
- R3.5. The pencil sum shall read "4 + 6 + 5 + 3 + 5 = 23 min", summed from the picks' segment minutes.
- R3.6. The "Save this outline" and "Copy as script" stamps shall show. WHEN either is pressed THEN the "Not built yet" panel shall open. "or download .md" shall show under "Copy as script" and open the panel too.
- R3.7. A "Build it" control shall show on the invite note and open the panel. An unrated segment shall show "New" instead of a tally.
- R3.8. A visually hidden `h1` "Build a talk" shall be the first heading.

## R4. The Memory screen

Map: "The Memory". Mock: `Desktop_memory.png`, `Mobile_memory.png`.

- R4.1. The search note (venue, audience and note text), the Date and Audience selects built from the gigs, and "Reset filters" shall work in the browser against the fixture.
- R4.2. The tape shall read "<n> gigs · newest first", with n from the data (7 for Dana). WHEN filters match nothing THEN it shall read "No matches. Try another filter."
- R4.3. The rope and clothespin tickets shall show venue, date, minutes, audience, the gig's rating as tally marks, the note, and the sequential stub number.
- R4.4. A "Log a gig" tape shall show and open the panel.
- R4.5. The count tag shall be a `role="status"` region so screen readers hear filter results.
- R4.6. The page `h1` shall be "The Memory".

## R5. Segment screen

Map: "One segment". Mock: `Desktop_segment.png`, `Mobile_segment.png`, `Mobile_back.png`.

- R5.1. The picker shall list live (not retired) segments by title, grouped by talk. Retired segments shall not appear in the picker or pager, and shall render at their URL.
- R5.2. The front card shall show the segment title, the exact stored text with its paragraphs, and the stats line "<n> min · <n> talks · <x> average" with the average as tally marks plus words.
- R5.3. The back card shall list "Used in these talks" (gigs that used the segment, with a tally per gig), and "Sources" with each stored source, and an "Add a source" button that opens the panel.
- R5.4. WHEN the screen is wider than 850px THEN the front and back cards shall show side by side with the flip arrow. WHEN 850px or narrower THEN the Front and Back tabs shall swap the cards, with `aria-pressed`, and the turn animation only when `prefers-reduced-motion` allows it.
- R5.5. The pager shall read "<i> of <n>" over the same live segments as the picker, with Previous and Next links that have accessible names.
- R5.6. A "Back to outline" link shall go to `/`.
- R5.7. An unknown id shall show a written "not found" state with a link back, not a blank page.

## R6. Tally marks

Map: "Tally hover shows 5/5: drop". PRD G8 carry-over.

- R6.1. A rating or average from 1 to 5 shall render as tally marks, rounded to the nearest whole number for the mark. The exact average shall show in words ("4.5 average") where the mock shows one.
- R6.2. The system shall draw `one.svg`, `two.svg` and `three.svg` from the stroke paths of `tally.svg` and `four.svg` in `public/materials/`, and shall show them beside the originals before the build relies on them.
- R6.3. Every tally shall carry a visually hidden "<n> of 5" label. The text "5/5" shall not appear in any rendered page.
- R6.4. A tally shall stay visible on hover and focus. A null rating shall show "New", never a mark.

## R7. "Not built yet" panel

Map: rows marked "not yet" and every later-block control.

- R7.1. The system shall build one panel in the mockup's dialog materials, opened from every later-block control: Build it, Save this outline, Copy as script, or download .md, Add a segment, Add a source, Add a talk, Log a gig, Export my data, Sign in.
- R7.2. Each control shall be a real `button` (or a link that opens the panel). The panel shall name the control and say in plain words that the feature comes later.
- R7.3. The panel shall trap focus, close on Escape, return focus to the control, and have an accessible name.
- R7.4. No control shall save, fetch, copy or download anything in this block.
- R7.5. "Add a talk" in the nav shall open the panel on every screen.

## R8. Written empty and error states

Security steering: every screen has a written error state. Ugly case 01 (zero talks).

- R8.1. WHEN there are no talks THEN Build shall show "No talks yet. Add a talk and your outline will build here." with an "Add a talk" button (the panel).
- R8.2. WHEN there are no gigs THEN the Memory shall show one blank stub: "No gigs yet. Log your first one.", with a "Log a gig" link (the panel).
- R8.3. WHEN there are no segments THEN the Segments route shall show "No segments yet." and a link back.
- R8.4. WHEN a page cannot read or validate its data THEN it shall show a plain written error in a tag tape, never a blank page.

## R9. Security, accessibility and carry-over fixes

Steering: `security.md`, `a11y.md`, `ui-fidelity.md`. PRD G8.

- R9.1. Fixture text shall render as React text. The diff shall contain no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function` or string timers.
- R9.2. Body text shall be at least 16px, except the mock's 14px stub line. Rotations shall stay within ±1.5 degrees on cards that hold reading text. The decorative pieces copied from the mock keep the mock's angle (sticky note -1.6, wordmark -2, demo ribbon -2, flip card -7).
- R9.3. Every control shall have a visible 3px focus ring with a 2px offset, and a 44px tap target. Headings shall be in order. Landmarks (`header`, `nav`, `main`, `footer`) shall exist.
- R9.4. WHEN `prefers-reduced-motion` is set THEN no card, pin or page animation shall run.
- R9.5. The stray period under item numbers 2, 3 and 4 on mobile shall not appear. The screenshot for Build at 390px shall show it fixed.
- R9.6. At most five files shall use `'use client'`: the nav menu, the panel, the Memory filters, the segment viewer, and one dialog opener. Everything else shall be a server component.

## R10. Carry-over decisions

- R10.1. `.gitattributes` shall gain `* text=auto eol=lf` above the existing `design/** -text` line. Files under `design/` shall keep their bytes.
- R10.2. `eslint-config-next` shall be removed from `package.json` and the lockfile, with nothing added, and lint, tests and build shall still pass. The `ERESOLVE` warning shall be gone.
- R10.3. CI shall run `npm run build` after lint and before test.
- R10.4. CI shall fail if `AGENTS.md` changes during the build (a `git diff --exit-code AGENTS.md` step after the build), and the step shall be shown failing once.
- R10.5. The README Status line shall make `CHECKLIST.md` and `docs/prd.md` real links. Nothing else in the README shall change.

## R11. Screenshots

PRD G8, `ui-fidelity.md`. Done line.

- R11.1. `scripts/screenshots.mjs` (no new package) shall start the built app, take a full-height Edge headless screenshot of each screen at 390px and 1440px, and save them.
- R11.2. The script shall also build a small HTML page with the mock on the left and the build on the right, screenshot that with Edge, and save one side-by-side PNG per screen and width under `screenshots/block-3/`.
- R11.3. The mock side shall be the mockup rendered by Edge at the same width and route (`#build`, `#memory`, `#segment0`), and the committed `design/studio-mockup/Screens/*.png` shall stay the reference.
- R11.4. The side-by-side set shall cover Build, Memory and Segment at 390px and 1440px, plus the Segment back card at 390px: seven images.
- R11.5. WHEN Edge is not at the known path THEN the script shall say so and exit 1, never skip silently. The script shall take no secret and no network.
- R11.6. The images shall be committed. Known differences (the 7th gig, data text, the fixed stray period, the hidden `h1`) shall be listed in `KIRO-NOTES.md`.

## R12. Test (T-1)

Test budget: one render test, proved red once.

- R12.1. `tests/render.test.mjs` shall compile the `.tsx` files with `typescript`, render each screen with `react-dom/server` from the Dana fixture, and assert: it does not throw, the rendered HTML has no "5/5", Build shows five outline cards, the sum "23 min" and the gap text, Memory shows 7 tickets, and Segment shows the exact stored text.
- R12.2. The same test shall render the zero-talks case (ugly case 01) for all three screens and assert a written empty state, never blank HTML.
- R12.3. The test shall make no network call and shall add no dependency.
- R12.4. WHEN the test is first written THEN it shall be shown failing once (for example by changing a stored sum) and passing after the restore.
- R12.5. The existing four test files shall keep passing (`npm test`).

## R13. Lint, build, CI and handoff

- R13.1. `npm run lint`, `npm test` and `npm run build` shall exit 0 locally and in CI, and the Job-line check shall list nothing.
- R13.2. The system shall check `git status` for `AGENTS.md` changes after `npm run build`.
- R13.3. `KIRO-NOTES.md` shall get a "Block 3" section with the red-once evidence, the cork result, the screenshot differences, the three checkpoint answers (passed, leftovers, toward the done line), and the open items for later blocks.
- R13.4. The system shall tick "Build a talk screen matches the mockup", "The Memory screen matches the mockup", "Segment detail screen matches the mockup" and "Side-by-side screenshots pass, desktop and mobile" only when the screenshots show it. "Shara approves the mock-to-build map and 4 extra screens" waits for Shara.
- R13.5. The system shall run the reviewer agent against this spec and the PRD. IF the reviewer has no shell THEN the system shall run the commands and give it the output. Blockers are fixed in their own commit.
- R13.6. The system shall open the PR with a summary and an evidence list, and stop. Shara merges. After the merge the system shall tick "Block 3 PR merged" and delete the branch.

## Out of scope

Model calls and routes, the .pptx and draft readers, Add a talk, Log a gig, What changed and the invite editor screens, saving and the browser copy of the demo outline, sign-in, export logic, loading, fallback and error states that belong to Block 5, the return nudge and backfill, deploys, any change under `design/`, `contract/`, `demo/` or `migrations/`.
