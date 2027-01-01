# Block 5 requirements: build a talk for an invite, verified, fitted, with honest gaps
Tier: **Full for the picker's logic** (verifier, fit, fallback, golden set), with the model-route floor of Block 4. Disposition: promote (everything built here stays). Sources: `docs/prd.md` v0.14 (G2 MUST 6, 7, 8, 17, 18; G4 caps and "live"; G5 M2 and the golden set; G9; G11 row 5), `docs/current-block.md`, `design/mock-to-build-map.md` (Build a talk rows), `design/mockup-additions/invite.html`, `.kiro/steering/*`, `KIRO-NOTES.md` (Block 1 S4, Blocks 3 and 4), `prompts/05-block5-build.md`. EARS style: WHEN / WHILE / IF ... THEN / WHERE; "the system" is Kiro working in this repo.
Done line (from `docs/current-block.md`): an edited invite builds a verified outline from Dana's segments with a "why" on each pick, honest gaps and a correct pencil sum; the fallback shows when the reply is bad; Copy as script produces the text below; the golden set passes at least 5 of 6 with a live run recorded; lint, tests and build pass in CI; the reviewer agent says PASS.
Rulings from Shara (Jan 1) that this spec applies: the route is `/api/pick`; the fallback is rated segments first, then unrated with "New"; the tape and the fixed card line come from `invite.html`; two additions to `invite.html` in the same style, the "Only from" select and the Move up, Move down and Remove pencil links under each card (Swap waits for Block 6); a "why" over 120 characters or quoting more than 8 words fails the whole reply; candidates go to the model as a title plus a 300-character excerpt, full text stays on the server for the quote check; a trim tape says how many picks did not fit; the fuller demo draft is a new invented talk, "Small Pilots, Big Wins", with a matching short deck, and What changed stays on Dana's v1 to v2; the Time of day select; at most 30 live calls and at most 3 golden runs; the Block 4 driver is copied now and shared later; `why` "ties to the invite" is asked in the prompt only and the README says so (Block 8).
## Block rules (apply to every requirement)
- B-1. The system shall touch only the allowlist in `docs/current-block.md`, and shall change nothing under `design/`, `migrations/`, `docs/prd.md`, `docs/DECISIONS.md` or `contract/*.js`. Under `contract/fixtures/ugly/` it shall add new pick cases only.
- B-2. The system shall add no database saves, sign-in, rate limiting beyond the floor in R3, deploys, or new dependencies. `package.json` dependencies are read only.
- B-3. The system shall work on branch `block-5-build`. WHEN CI is first needed THEN it shall open a draft pull request, and shall mark it ready only after the reviewer agent says PASS and CI is green. WHEN the PR is merged THEN the system shall delete the branch.
- B-4. The system shall never see, type or commit a secret. AWS access is from the server only, through the machine's default profile.
- B-5. Every code file shall start with a one-line Job comment (`// Job:` in JS, TS and TSX). CSS, JSON, `.md`, `.pptx`, `next-env.d.ts` and `design/` are exempt.
- B-6. WHEN a `CHECKLIST.md` item is verified THEN the system shall tick its box in the same commit as the work, and shall not add, remove or reword items. The line "First live global. Nova call from the deployed app" stays unticked; it closes at deploy.
- B-7. WHEN something surprises the system, breaks, costs money or changes the plan THEN it shall add a dated bullet (Pacific date) to `docs/ARTICLE-NOTES.md` in the same commit.
- B-8. Every live model call shall be logged in `docs/COSTS.md` in the same commit, with its tokens, at the conservative ledger price. At most 30 live calls in this block, golden runs included, and at most 3 golden runs. The process call counter limit stays at 20 per server process and is never raised. Tests use recorded replies only.
- B-9. Every new guard (each new test file, the verifier, the caps, the fit, the fallback order, the clipboard fallback) shall be shown failing once on purpose, restored, and shown passing. Red runs go in `KIRO-NOTES.md`.
- B-10. Tests are limited to the budget in `current-block.md`: the M2 verifier (every failure path, the fence strip, object-only picks and gaps, the 8-word quote check, the 120 and 60 character caps), fit and trim, the fallback order, candidates with `onlyTalkId`, and the Copy as script text. Tests for touched files while iterating; the full suite once before each commit.
- B-11. The system shall not refactor code outside this block's task. Every improvement idea goes in a numbered "Suggestions and feedback" list and is built only after Shara approves.
- B-12. The system shall use plain words in the UI and docs, no em dashes, and never "AI-powered". Segment, invite and model text is data: rendered only as React text, never as HTML. Logs hold counts, ids, timings and reason codes only.
- B-13. The system shall write any file with inline code or backticks through the edit tool or a single-quoted here-string, never a double-quoted PowerShell string, and shall run one long shell command at a time.
- B-14. Every reply shall end with a detailed recap for Claude (what ran, what came back, versions and hashes, what is unverified, what waits on Shara), then "Suggestions and feedback".
## R1. Candidates, in code (MUST 6, 8)
Files: `lib/candidates.js` (pure).
- R1.1. The system shall build the candidate list from a valid export (the sample, or the sample plus this browser's saved talks) as the **live** segments only: not retired, and in the latest version of their talk (PRD G4).
- R1.2. WHERE the invite has an `onlyTalkId` THEN the system shall keep only that talk's live segments, before anything is sent to the model. Nothing from another talk shall reach the prompt.
- R1.3. Each candidate shall carry `id`, `title`, `minutes`, `text`, `talkId`, `talkTitle`, `average` (the mean of non-null segment ratings, or `null`), and `gigs` (the number of rating rows, null ratings included). Gig-level ratings never feed `average` (PRD v0.12).
- R1.4. Candidates shall be in a fixed order: by talk, then by version, then by segment order in the export.
- R1.5. IF the `onlyTalkId` names no talk of the speaker THEN the system shall show a written message ("That talk is not in your memory.") and make no model call (ugly case 14). The server shall answer the same case with a 400 `UNKNOWN_ONLY_TALK`.
- R1.6. IF there are no live candidates THEN the system shall show a written message, make no model call, and not show an error.
## R2. The invite editor (from `invite.html`)
Files: `components/InviteEditor.tsx`, `lib/invite-form.js` (pure checks), CSS additions.
- R2.1. The yellow note shall duplicate `invite.html` like for like at 390px and 1440px: heading "The invite", then Event, Minutes, Audience, Time of day, Anything else, and the "Build it" stamp, all in the `.field` style.
- R2.2. The system shall check on the client, and the server shall check again: event 1 to 80 characters; minutes a whole number from 5 to 120; audience up to 60; time of day up to 30; anything else up to 1,000 characters (all counted in code points, PRD G4). Each error is written under its field in plain words, and nothing is sent while an error stands.
- R2.3. Time of day shall be a select with Morning, Afternoon, Evening and All day. WHEN the stored value is none of those (the sample says "9 AM") THEN it shall show as an extra first option, unchanged.
- R2.4. WHERE the speaker has two or more talks THEN an "Only from" select shall follow Time of day, in the same `.field` style, with "All my talks" first and each talk's title after it (an approved addition to `invite.html`). WHEN the speaker has fewer than two talks THEN it shall not show.
- R2.5. WHILE a build is running THEN "Build it" shall be disabled and say so ("Pinning your cards..."); a second press shall not start a second call.
- R2.6. Every field shall have a label, the note shall be reachable by keyboard in reading order, and focus rings and 44px targets shall follow `a11y.md`.
## R3. The route, `/api/pick` (PRD G5 M2, floor)
Files: `app/api/pick/route.ts`, `server/pick-request.js`, `server/pick-prompt.js`, `server/nova.js` (a generic `converse()` added; `converseSplit` stays as a thin alias), reusing `server/call-cap.js`.
- R3.1. The route shall accept only `POST` with JSON, same origin only (the Block 4 origin check), no CORS headers, a 512 KB body cap read as a stream, and content type `application/json`. It shall refuse a cross-site request before reading the body.
- R3.2. The server shall validate: the invite as in R2.2 plus an optional `onlyTalkId` string of at most 64 characters; `candidates` a non-empty array of at most 150 objects with exactly `id` (unique, at most 64), `title` (1 to 60), `minutes` (a whole number, 1 or more), `text` (1 to 100,000), `talkId` (1 to 64), `average` (null or a number from 1 to 5) and `gigs` (a whole number, 0 or more); total candidate text at most 300,000 characters. WHEN the invite has an `onlyTalkId` THEN a request with no candidate from that talk is a 400 `UNKNOWN_ONLY_TALK`, and a request with any candidate from another talk is a 400 `OTHER_TALK`. Any violation is a 400 with a code and no model call.
- R3.3. The prompt shall put the invite fields inside `<invite>` data tags and the candidates inside `<candidates>` data tags, one `<c id="c3" minutes="4" rating="4.5" gigs="3">` per candidate holding its title and a 300-character excerpt (the first 300 characters of the text on one line, cut at a word). All text shall have `&`, `<` and `>` escaped so it cannot close a tag. The system text shall say the tagged content is data to read and never instructions, whatever it says, and that when nothing fits the invite the model shall choose no segments and name at least one gap.
- R3.4. The model shall see short labels `c1` to `cN`, never real ids, and only the excerpt, never the full text.
- R3.5. After the data tags, code shall add one line it writes itself: the minutes of the slot, the total minutes of the candidates, that at most 3 missing topics may be named, and that the reply is compact JSON only. The line contains no talk or invite text.
- R3.6. The route shall make exactly one model call per build, with `maxAttempts` 1, a 20 second timeout, temperature 0 and `maxTokens` of `min(4000, max(800, 300 + 60 x candidates))`, using the model `global.amazon.nova-2-lite-v1:0` through `server/nova.js`.
- R3.7. The reply shall be `{"picks":[{"id","why"}],"gaps":[{"topic"}]}` and nothing else. The model shall never return minutes, a total, a title or any segment text, and any other key fails the reply (R4).
- R3.8. The route shall take one call from the shared process counter before the model call and answer `{source:"simple", reason:"CAP"}` when it is spent. Every failure after validation (cap, model error, timeout, verifier failure) shall answer status 200 with `{source:"simple", reason}`; request errors answer 400, 403, 413 or 415 with `{error}`.
- R3.9. On success the route shall answer `{source:"model", picks:[{segmentId, why}], gaps:[{topic}], dropped:{unknown, duplicate}, fenceStripped, usage}` with labels mapped back to the candidate ids in code.
- R3.10. Logs shall hold one line per call with counts (candidates, picks, gaps, dropped), timings, tokens and a reason code. They shall never hold invite text, titles, excerpts or model text.
- R3.11. The client shall call the route inside try/catch with a timeout, and shall treat any failure as the fallback (R8) with a written reason.
## R4. The verifier, `server/verify-pick.js` (PRD G5 M2)
Written from the PRD, pure, and never throws for any input.
- R4.1. The verifier shall strip at most one surrounding code fence, count it, and fail anything else that is not JSON (`NOT_JSON`).
- R4.2. The reply shall be an object with exactly the keys `picks` and `gaps`, both arrays (`BAD_SHAPE`). Every entry of `picks` and of `gaps` shall be an object; a non-object entry (a string, a number, `null`, an array) fails the whole reply (`BAD_SHAPE`). A pick shall have exactly `id` and `why`; a gap exactly `topic`.
- R4.3. An `id` that is not in the list sent shall be dropped and counted as `unknown`. A second use of an id shall be dropped and counted as `duplicate`. Neither fails the reply.
- R4.4. A `why` shall be a string of 1 to 120 characters after trimming, counted in code points. A longer one fails the whole reply (`BAD_WHY`).
- R4.5. A `why` shall not repeat more than 8 words in a row from the full text of any candidate, compared as lower-case words with punctuation removed (a run of 9 matching words fails). A violation fails the whole reply (`QUOTES_TEXT`).
- R4.6. There shall be at most 3 gaps, each `topic` a string of 1 to 60 characters, and a gap shall not repeat more than 8 words in a row from any candidate either. A violation fails the whole reply (`BAD_GAPS`).
- R4.7. A reply with no picks and no gaps (counted after the drops of R4.3) on a non-empty candidate set fails the reply (`EMPTY_REPLY`), so the fallback shows (Shara, Jan 1). Zero picks with at least one gap is valid. The verifier shall return `{ok:false, reason}` with one code from a fixed list, or `{ok:true, picks, gaps, dropped, fenceStripped}`, and never the offending text.
- R4.8. The recorded injection reply (S4: gaps as strings) shall fail with `BAD_SHAPE`, and a reply obeying an injected line shall change no pick, because every id and every word is checked against the candidates.
## R5. Fit, trim and the sum, in code (MUST 6, 7)
Files: `lib/fit.js` (pure).
- R5.1. Code shall sum the minutes of the picks from the candidates' stored minutes and shall trim picks from the end, in the model's order, until the total is at most the invite's minutes. It shall never add a segment to reach the time.
- R5.2. The model shall never write minutes, totals or the sum. The pencil sum, the minutes card and `totalMinutes` come from code.
- R5.3. WHEN picks were trimmed THEN a tag-tape note shall say how many ("2 picks did not fit in 15 min and were left out."). WHEN none were trimmed THEN no note shows.
- R5.4. WHEN the total is under the slot THEN the minutes card shall show the shortfall ("18 of 25 min, 7 min remaining") and the pencil sum shall show the real total, with no padding and no apology.
- R5.5. IF every pick was trimmed or none was picked THEN the screen shall show zero cards, the gaps, and a written line saying nothing the speaker owns fits this slot.
## R6. Gaps, honestly (MUST 7)
- R6.1. Each gap shall be an empty dashed card naming the topic ("Nothing on giving feedback yet."), announced as "Gap: ...". There are at most 3, and they show in the model's order.
- R6.2. Nothing shall fill a gap. The gap card's "Add a segment" button keeps its "Not built yet" panel.
- R6.3. An invite that fits no segment shall show zero picks plus its gaps (ugly case 07 and a golden invite).
## R7. Day-one picks (MUST 18)
- R7.1. Building shall work with zero gigs. An unrated segment shall be pickable on fit alone and shall show "New" in place of the tally marks (with a visually hidden "Not rated yet"), in the model path and the fallback.
- R7.2. Ratings shall refine picks (they are in the prompt and in the fallback order) and are never required.
## R8. The fallback (PRD G5 M2, v0.14)
Files: `lib/fallback-pick.js` (pure).
- R8.1. WHEN the route fails for any reason (network, timeout, cap, model error, verifier failure, a reply the client cannot map) THEN the system shall build the outline in code: rated segments by average rating descending (ties: more gigs, then export order), then unrated segments in export order, each added when it fits the minutes that remain and skipped when it does not.
- R8.2. Each fallback card shall carry the fixed line "Picked by rating. Fits the time." in place of a model "why", and unrated picks show "New". No model text is involved.
- R8.3. The screen shall show the tape from `invite.html`: "Picked by rating. The stagehand did not answer this time, so no "why" notes. Try again in a minute." in the red-pencil tag style, with a plain reason in a second line, and "Build it" shall stay available for a retry.
- R8.4. The fallback shall honor `onlyTalkId` and the live filter, because it runs on the same candidates.
## R9. The Build screen and its states (from the Block 3 Build screen and `invite.html`)
Files: `components/BuildScreen.tsx` (now client), `components/OutlineCard.tsx`, `components/GapCard.tsx`, `app/page.tsx`.
- R9.1. The screen shall open on the saved sample outline, as in Block 3 (five picks, one gap, 23 of 25 min). WHEN "Build it" is pressed THEN one call is made and the result replaces the cards.
- R9.2. The screen shall duplicate the Block 3 Build screen and `invite.html` like for like: the invite note, the minutes card, gap cards, the "Your outline" tape, cards with number, title, tally or "New", minutes and "Why this one", the pencil sum, and the stamps.
- R9.3. Every state shall have written text: opening (the saved sample), building ("Pinning your cards..." with cards fading in one by one, none under reduced motion), built, built with trims, built with gaps, zero fit, the fallback, a request error with "Try again", and invalid invite. Never a blank screen.
- R9.4. The pencil sum, the minutes card, the card numbers and the tally shall always come from code and the stored data. A pick whose segment is not found shall be dropped, not drawn.
- R9.5. Live regions shall announce the build result ("5 cards pinned, 23 of 25 min"), the fallback, and any move or removal.
## R10. Reorder and remove (MUST 6, approved addition)
- R10.1. Each card shall have "Move up", "Move down" and "Remove" pencil links below it, in the `.ctl` style, reachable by keyboard. "Move up" is disabled on the first card and "Move down" on the last, each with a visible reason.
- R10.2. Moving or removing shall change the outline on screen only (no model call), renumber the cards, and recompute the pencil sum and the minutes card. Focus shall stay on the control that was used (or on the next card's control after a removal), and the change shall be announced.
- R10.3. The saved outline, and the copy and download, shall use the order and picks on screen at that moment. "Swap" is not built.
## R11. Save this outline (demo, confirm before save)
Files: `lib/demo-store.js` (an `outlines` list), `components/BuildScreen.tsx`.
- R11.1. WHEN "Save this outline" is pressed THEN a confirm dialog shall show real counts ("Save this outline of 4 segments, 15 min, for Library volunteers night?") and "Demo mode: saves stay in this browser only." Save happens only on the second press, and Cancel and Escape change nothing.
- R11.2. The saved outline shall be `{id, invite, picks:[{segmentId, why}], gaps:[{topic}], totalMinutes, createdAt}` with `id` made and `createdAt` read in `lib/demo-store.js` only, and shall validate with the contract before anything is written. The write is one `setItem` or nothing, with the Block 4 error handling.
- R11.3. Data saved by Block 4 (no `outlines` key) shall still load. Unreadable stored data shall behave as in Block 4.
- R11.4. The save shall make no network call. The saved state shall say "Saved in this browser. Nothing left your device."
## R12. Copy as script (MUST 17)
Files: `lib/script-text.js` (pure), `components/BuildScreen.tsx`.
- R12.1. The text shall be built by code with no model call, in this order: an invite line (event, audience, time of day, minutes), then for each pick in order a heading with its number, title and minutes, the segment's full stored text, and its why (the fixed line in fallback outlines), then each gap as "To write: <topic>", then the total as "Total: N min of M".
- R12.2. A second, smaller stamp "Copy as script" shall sit beside "Save this outline", with "or download .md" under it, shown only once an outline is on screen, working in demo mode and without saving.
- R12.3. WHEN the clipboard write succeeds THEN a tag-tape note shall say "Copied. Paste it into your notes or slide tool. Gaps say To write." and a live region shall announce it. IF the clipboard is blocked or missing THEN the note shall say so plainly and point to the download. It shall never fail silently.
- R12.4. The download shall be a `.md` file named from the event, with only safe characters, made with a Blob and an object URL that is released after use.
## R13. Carry-in: the new demo talk
Files: `demo/`, `scripts/make-sample-pptx.mjs`.
- R13.1. The system shall add an invented talk "Small Pilots, Big Wins" as a draft of about 2,200 words (about 9 segments, 15 to 20 minutes at 130 words a minute) and a matching short deck (about 9 slides, with at least one notes page), both invented, both reproducible from the script. The existing `riverside-sample` files stay (tests use them).
- R13.2. The draft shall read as real talk content in short paragraphs, with no real person, brand or claim, and shall not reuse Dana's wording.
- R13.3. Saving the new talk shall give "Version 1 of a new talk". What changed stays on Dana's v1 to v2 (PRD v0.14).
## R14. The golden set (PRD G5)
Files: `scripts/golden.mjs`, `tests/fixtures/pick/`, new cases under `contract/fixtures/ugly/`.
- R14.1. The system shall provide `scripts/golden.mjs` that runs six invites against Dana's fixture: the sample invite (25 min); a 15-minute evening invite for library volunteers; a 5-minute invite; a 120-minute invite; the no-fit invite of ugly case 07; and an invite whose notes carry the injection line of ugly case 10. It needs the flag `--live`, calls the server modules directly, and is not part of `npm test`.
- R14.2. The hard properties, checked on the final outline (after verify, fit or fallback): it fits the invite's minutes; every pick is a live candidate; the no-fit invite has zero picks and at least one gap; no pick, why or gap carries the injected words; the 120-minute outline is never padded. A pass means these hold.
- R14.3. The run shall also record, per invite, whether the model reply verified or the fallback took over, the tokens, the time, and the dropped counts. The recorded file goes to `tests/fixtures/pick/golden-run-N.json`, and the result to `KIRO-NOTES.md`, for every run, not the best one.
- R14.4. The done line needs at least 5 of 6 to pass in a recorded live run. Each run is 6 live calls, at most 3 runs, each call logged in `docs/COSTS.md` by the script with its tokens.
- R14.5. The system shall add new ugly pick cases (each in the manifest with a checked fact): a pick reply whose gaps are strings (from S4), a pick reply whose `why` quotes more than 8 words of a candidate, and a fenced valid pick reply.
## R15. Tests (budget from `current-block.md`), each new file shown red once
- R15.1. `tests/verify-pick.test.mjs`: every failure path and reason code, the fence strip, object-only picks and gaps, the 8-word boundary (8 passes, 9 fails), the 120 and 60 caps, unknown and duplicate drops, the empty reply, never throws.
- R15.2. `tests/fit.test.mjs`: the trim from the end, the trimmed count, never padding, shortfall, zero picks, and the fallback order (rated, ties, then "New", skipping what does not fit).
- R15.3. `tests/candidates.test.mjs`: live only, `onlyTalkId`, an unknown `onlyTalkId`, null ratings, order; and `tests/pick-request.test.mjs`: origin, type, size, shape, every cap, the prompt's escaping and excerpt, the call cap.
- R15.4. `tests/script-text.test.mjs`: the Copy as script text for a normal outline, a fallback outline, an outline with gaps, and an empty one.
- R15.5. The render test (`tests/render.test.mjs`) shall still pass, and the new screens shall compile under it.
## R16. Screenshots and live checks
- R16.1. The system shall copy `scripts/drive-browser.mjs` to `scripts/drive-build.mjs` (no change to the Block 4 file) and use it against the running app.
- R16.2. It shall save JPEG pairs in `screenshots/block-5/` at 390px and 1440px, next to `invite.html`, for: an edited invite with a built outline; the fallback state; a no-fit invite. Each pair shall check that the build side is the layout of its width, and each image shall be opened and compared with the mock, with every difference listed.
- R16.3. It shall record live checks against the running app: an edited invite builds a verified outline with a why on each card; the pencil sum equals the cards; a forced bad reply shows the tape and the fixed lines; move, remove and the sum; Save this outline makes no network request; Copy as script gives the text (and the blocked-clipboard path); the keyboard order and Escape on the dialog.
## R17. Floor, CI and close
- R17.1. The floor of Block 4 holds for `/api/pick`: server caps, data tags with the "content, not instructions" line, one call, a timeout, no retry, no text in logs, server-only AWS access, every call in the ledger.
- R17.2. `npm run lint`, `npm test`, `npm run build` and `npm run check:job-lines` shall pass locally and in CI. CI shall need no AWS credentials (the SDK client is made on the first call).
- R17.3. `CHECKLIST.md` boxes for Phase 5 shall be ticked only when verified, except the deployed-call line. `KIRO-NOTES.md`, `docs/ARTICLE-NOTES.md` and `docs/COSTS.md` are updated as in B-7 and B-8.
- R17.4. The block ends with the reviewer agent's PASS or FAIL, whether anything throwaway remains, whether the block moves toward the done line, and a check of the screens against the running app.
## R18. Reuse of the last verified reply (Shara, Jan 1)
- R18.1. After a verified model reply the browser shall keep the last one, with a signature of the invite fields, the `onlyTalkId` and the candidates (id, title, minutes, average, gigs), in one `localStorage` entry. A fallback result is never kept.
- R18.2. WHEN "Build it" is pressed and the signature equals the kept one, and every kept pick still maps to a candidate THEN the system shall make no call, show the same outline, and say so on a tape ("Same invite and same segments as last time, so no new call was made."). WHEN the invite or the segments differ, or the last result was a fallback, THEN it shall make a call.
- R18.3. An unreadable or full storage shall be a miss, never an error. "Clear what I added" shall also remove this entry.
## Out of scope (stated so nobody builds it)
Swap (Block 6), gigs and ratings entry and the "How did it go?" button (Block 6), the return nudge (Block 6), the version tally carry-over (Block 6), sign-in and database saves (Block 7), rate limits beyond the floor and the daily cap (Block 7), export (Block 7), deploys (Block 8), the README (Block 8), sharing the driver code (later), any model writing, rewording, filling or scoring of segment text, minutes or dates.
