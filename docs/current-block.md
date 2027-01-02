# Current block

**Block 6: The Memory.** Tier: **Working**, with the model-route floor unchanged. Prompt: `prompts/06-block6-memory.md`.

Step 1, before anything else: **the gap fix (PRD v0.15).** `server/verify-pick.js` accepts a gap written as a plain string and converts it to `{topic}` in code, with the same 60-character cap and quote check. Picks stay strict. One test built from golden run 2's invite 5 reply (in `tests/fixtures/pick/`), shown red once. One golden run after it (6 live calls) to confirm the no-fit invite now shows gaps.

Scope (PRD G2 MUST 4, 5, 6 Swap, 10, 19, 20; G11 row 6), built on the approved mockup addition `design/mockup-additions/gig.html` (Shara approved Jan 1, on a card):
- **Log a gig:** venue, date, length, audience, a 1 to 5 rating for the whole gig, an optional one-tap 1 to 5 per segment, a one-line note. Reached from the "Log a gig" tape on The Memory. Confirm before save. Rating, minutes and audience optional (v0.12).
- **"How did it go?" (MUST 19):** a stamp on a saved outline opens Log a gig prefilled from the outline (venue from the event, audience, minutes, the picked segments listed for stars). Adds `Gig.outlineId` to the contract and one new migration for `gig.outline_id`.
- **Return nudge (MUST 20):** on opening the app, if a saved outline's date has passed and no gig links to it, a tag-tape note opens the prefilled form. Dismissible. No email or notifications. If outlines have no date yet, propose the smallest way to capture one.
- **Sources (MUST 5):** add a source to a segment (title, URL or citation, date checked). URLs render as text or as links only for https. The source title shows on the back card.
- **Ratings flow into the picker:** a gig rating and per-segment ratings update tallies, the Memory and Segment screens, and Build a talk candidates.
- **Tallies across versions:** build the `replaces_segment_id` carry-over from PRD G4 so a new version's matching segments keep their ratings history (the same match rule as What changed).
- **Swap (MUST 6):** a "Swap" pencil link on each Build card, replacing a pick with another live candidate that fits the remaining time.
- **Fixes carried in:** the Memory date filter collision (match on the stored date, not the "Nov 12" text); the demo store keeps everything new in the same one browser key.

File allowlist: `.kiro/specs/6-memory/**`, `app/**`, `components/**`, `lib/**`, `server/**`, `public/**`, `tests/**`, `scripts/**`, `demo/**` (invented content only), `contract/gig.js`, `contract/segment.js`, `contract/outline.js` and `contract/fields.js` with their tests and guard tests (only what PRD G4 and MUST 19 and 20 name), one or two NEW migration files (never edit an old one), `contract/fixtures/ugly/**` (new cases only), `KIRO-NOTES.md`, `docs/ARTICLE-NOTES.md`, `docs/COSTS.md`, `CHECKLIST.md` (tick boxes only), `docs/current-block.md`, `screenshots/block-6/**`, git metadata.

Read only: `design/**`, existing `migrations/**` files, other `contract/*.js`, `package.json` dependencies (no new dependency).

Must not appear in the diff: sign-in, database saves from the app, rate limiting, deploys, new dependencies, export (Block 7), any change under `design/`, any edit to an existing migration.

Model call budget: at most 12 live calls (the one golden run plus spare). Tests use recorded replies.

Test budget: the string-gap fix; gig save with and without ratings; the prefilled form from an outline; the nudge rule (date passed, no linked gig, dismissed); tallies after a new version; Swap fits the time; the date filter. Each new test file shown red once. Screenshots: Log a gig (blank and prefilled), The Memory with a new gig, a segment back card with a source, the nudge, at 390px and 1440px, JPEG.

Done when: a gig logged from a saved outline changes the tallies on Memory, Segment and Build; the nudge shows once for a passed date and can be dismissed; a source shows on the back card; Swap works; the no-fit golden invite shows gaps after the fix; lint, tests and build pass in CI; the reviewer agent says PASS.
