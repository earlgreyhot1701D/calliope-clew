# Calliope Clew: decisions so far

Dated log. Newest at the bottom. Nothing here is code yet.

## DEC-001 Idea (Dec 15, 2026)
The speaker app. Built from the private Speaker Clew note.
A memory of every talk first: each version, the story segments, where it was given, how the room took it, and the sources cited. Picking segments for a new invite is one use of that memory.
Mechanic: code fetches the speaker's real segments, the model picks and explains "why this one", code checks every segment it names exists and is word for word. Where nothing fits, it shows a gap. It never writes new material.
Category: likely Workplace Efficiency (not confirmed).
Held for later, not this build: Officiant, Care Notes.

## DEC-002 Name (Dec 20)
Calliope Clew, said kuh-LYE-uh-pee. Muse of eloquence. Tagline: "Remembers every talk you give, so the next one lands."

## DEC-003 Database (Dec 20)
Needs a database because the memory is the point. Plan to lean on Amplify Gen 3 managed Postgres and the data API so there is no database to run. About 5 or 6 tables: talks, versions, segments, gigs, ratings, sources. Export my data is MUST. To confirm in a spike.

## DEC-004 How talks get in (Dec 20)
| Way in | Plan |
|---|---|
| .pptx upload, read in the browser, text and notes only, no file storage | MUST |
| Paste or upload the Claude draft (.md) | MUST |
| PDF upload | STUB |
| Google Slides link | NEVER for this build |
The model proposes where segments split. Code checks every segment is word for word from the source. The speaker confirms before save.
Shara's deck pipeline: Claude (content) > Gamma (deck) > export .pptx.

## SPIKE-001 Gamma .pptx text (Dec 20): PASS for slide text
Deck: "What Happens When You Don't Follow These Principles" (2 slides).
| Check | Result |
|---|---|
| Opens with plain zip + XML, no library | PASS |
| Text in reading order | PASS |
| Text boxes | 14 to 17 per slide, already ordered |
| Junk | Slide-number badges ("1", "2") as their own boxes, filter them |
| Speaker notes | None. Gamma notes held only the slide number |
Finding: .pptx gives what the room saw. The Claude draft is the source for what was said.

## DEC-005 UI (Dec 20)
Index cards on a corkboard. Mockup: design/studio-mockup/ (HTML, screens, fonts, materials). Prompts for all three directions: design/mockup-prompts.md.
Fixes to carry into the build:
1. Mobile: stray period wraps under item numbers 2, 3, 4
2. Memory screen uses "5/5" text, rest uses tally marks. Use tallies everywhere
3. Mockup renders lists with innerHTML. Build uses textContent

## DEC-006: Dr. Kahlo plan review fixes (Dec 20, Shara: "apply them all")
- Daily AI cap and rate limit count in a Postgres `UsageCounter` table, not memory (serverless restarts reset memory).
- Dependency pinning starts at Block 2. Spikes don't pin.
- Hooks and CI (correctness lint + `// Job:` line test) are built in Block 2. None exist before then.
- Segment minutes default: word count / 130 wpm, rounded up, minimum 1. Version text max 100,000 characters. Invite notes max 1,000.
- Official rules read in full: deadline Jan 15 2027 11:59 PM PT only; category tag `#workplace-efficiency`; no third-party trademarks in the video; keep the app live until winners are announced.
- Checked against Kiro docs, no change needed: `fileMatchPattern` accepts an array; `.kiro/agents/*.md` with `tools: ["read"]` is valid; `.kiro/settings/sandbox.json` keys are valid.
- Accepted, not changed: design/mockup-additions is about 24 MB, mostly reference PNGs (2 MB HTML each). Under GitHub's per-file limits; the screens are needed for side-by-side checks.
- Dec 20, after Kiro's pre-check: Shara chose to remove `.kiro/settings/sandbox.json` (it blocked Kiro from ~/.aws). Kiro uses her existing AWS sign-in; no credential setup steps for Shara.

## DEC-007: Block 1 closed, model profile (Dec 20)
- Block 1 PASS: S2 (Gen 3 deploy, email sign-in, Postgres RLS), S3 (skill installed and used), S4 (5 of 6 after one counted fence strip, 0 unknown ids), S5 (7-day pause verified; requests don't wake it), S6 (Nova call, $10 budget, 4 alerts). 13 model calls, about $0.007.
- Model id is `global.amazon.nova-2-lite-v1:0`: S4 ran the same six invites on `us.` and `global.` with the same pass count and the same picks in 5 of 6; `global.` is the only profile with an official price ($0.30 / $2.50 per 1M tokens). Trade-off: talk text may be processed in any AWS region, disclosed in G7 and the README.
- The S2 preview app was deleted on Shara's go and verified gone.

## DEC-008: Block 2 pre-check rulings (Dec 27)
- Allowlist adds the scaffold files (`.gitignore`, `app/**`, `public/**`, `next.config.ts`, `tsconfig.json`, `next-env.d.ts`) and `docs/ARTICLE-NOTES.md`. Bare text-only `app/layout.tsx` and `app/page.tsx` allowed so Next builds.
- Job line per language: `// Job:` JS/TS, `-- Job:` SQL, `# Job:` YAML and shell. Exempt JSON/JSONC, generated `next-env.d.ts`, `design/`.
- `schemaVersion` 1 is current. The "older export" ugly fixture is version 0: recognized and flagged, never a crash.
- The slide-numbers-only ugly fixture is JSON of per-slide text boxes now; the binary .pptx fixture comes with the reader in Block 4.
- `typescript-eslint` named as a pinned dev dependency so lint covers .tsx (where `dangerouslySetInnerHTML` would appear).
- Pins approved as listed in Kiro's pre-check (next 16.5.1, adapter 1.1.0, @types/react 19.3.3, @types/node 24.19.5, eslint 10.17.0, typescript 5.9.3).
- Added test: every SQL column maps to a shape field (catches contract drift). Plain JS + JSDoc validators, no zod.
- Recaps stay detailed (Shara: "let's keep them detailed"), and article findings go in `docs/ARTICLE-NOTES.md`.

## DEC-009: Block 2 design rulings (Dec 27)
- `SegmentRating.rating` is nullable. A row records "used at this gig"; the rating is optional. Counts use rows, averages skip nulls.
- Outlines are not deleted with a talk. They can mix segments from several talks, so wiping them would lose the speaker's other picks. A pick whose segment is gone renders as "removed" (the same unknown-id path the verifier already has). No `outline_pick` table, no code-side delete.
- Version history principle, details in Block 4: unchanged segment text keeps its history; changed text starts a new segment linked to the old one.
- Invite caps: event 80, audience 60, timeOfDay 30. All caps count code points.
- Job-line hook runs on `Stop` (end of each turn). G10 updated.
- Approved as designed: `segment.text` equals its paragraphs joined by a blank line (validator checks it), negative cases inside T-1, SQL safety greps in T-3, `"type": "module"`, `eslint-config-next` pinned but unused for now, isolation check as a throwaway script (reusable test in Block 7). `npm run build` joins CI in Block 3.

## DEC-010: Unrelated talks and the README (Dec 27)
- Shara asked: what if the talks don't relate? Two cases. (1) The invite fits nothing: zero cards plus named gaps (already in the ugly fixture and golden set). (2) The speaker's talks are on unrelated subjects: the picker draws from all talks by default, each pick's "why" must tie it to this invite, and an optional "Only from" talk filter (`Invite.onlyTalkId`) narrows candidates in code before the model sees them.
- Never pad an outline to fill the time slot. Short with named gaps beats a stretch.
- README must have a "How to use it" section (Shara, Dec 27).
- Copy as script (Shara chose on a card, Dec 27): MUST 17, Block 5. Outline to clipboard and `.md`, segments in order with full text, gaps as "To write". Code only.

## DEC-011: First-run value (Dec 27)
- Dr. Kahlo's project review: the app gets smarter with gigs and ratings, but a new speaker starts with none, so value shows up late. Shara chose all four fixes on a card.
- MUST 18 (Block 5): Build works with zero gigs; unrated segments picked on fit, labeled "New".
- MUST 19 (Block 6): "How did it go?" on a saved outline opens Log a gig prefilled from it; per-segment stars optional. New optional field `Gig.outlineId` (additive migration in Block 6).
- MUST 20 (Block 6): in-app return nudge for a passed gig date with no linked gig. No email, no notifications.
- MUST 21 (Block 4): "Given this before? Log those gigs" on the Add a talk confirm screen.
- All four are code only, no model calls.

## DEC-012: Block 3 build decisions (Dec 31)
- Shipped SVGs are the mockup's own embedded drawings (equal to `design/studio-mockup/Materials/` minus a 7.7 KB provenance blob). New one/two/three tally SVGs drawn from the same strokes.
- Cork uses `Cork.png` (near-identical to the mock's canvas tile), no canvas code.
- Gig stub numbers are 1480 plus chronological rank.
- Plain `<a>` links; the segment picker navigates with `window.location`.
- Build and Memory get a hidden `h1`; the visible tape is an `h2` styled like the mock.
- Stamps get a 3px focus ring on `:focus-visible` (the mock's outline hid focus).
- The "Not built yet" panel covers every later-block control; no silent clicks.
- Reviewer agent has no shell: Kiro runs commands and writes output to `screenshots/block-3/RESULTS.md`; reviewer PASS is "provisional, output supplied".
- Open: `npm audit` reports a `better-auth` advisory with no fix yet (check in Block 7).
