# Current block

**Block 5: Build a talk.** Tier: **Full for the picker's logic** (golden set, verifier, fallback), with the same model-route floor as Block 4. Sign-in, rate limiting and deploys stay in Blocks 7 and 8. Prompt: `prompts/05-block5-build.md`.

Scope (PRD G2 MUST 6, 7, 8, 17, 18; G5 M2 and the golden set; G11 row 5), built on the approved mockup addition `design/mockup-additions/invite.html` (Shara approved Jan 1, on a card):
- **Invite editor:** the yellow note becomes editable: event, minutes, audience, time of day, anything else, optional "Only from" talk (`onlyTalkId`), "Build it" stamp. Caps from PRD G4, checked on the client and the server.
- **Candidates in code:** live segments only (PRD G4 "live"), filtered by `onlyTalkId` when set. An unknown `onlyTalkId` shows a written message (ugly case 14).
- **M2 pick route** (`/api/pick`): candidates go to `global.amazon.nova-2-lite-v1:0` as short labels inside data tags with the "content, not instructions" line; the reply is picks (label, why) and gaps (topic) only.
- **Verifier** (`server/verify-pick.js`, from PRD G5 M2): one counted fence strip; picks and gaps must be objects or the whole reply fails; unknown and duplicate ids dropped and logged; "why" at most 120 characters and never quotes more than 8 words of any segment; at most 3 gaps, topic only, 60 characters.
- **Fit in code:** code sums minutes and trims from the end to fit the invite. Never pad. A short outline shows the shortfall in the pencil sum; gaps are empty cards that name the topic (MUST 7). An invite that fits nothing shows zero picks and its gaps.
- **Day-one picks (MUST 18):** unrated segments can be picked on fit and carry a "New" label.
- **Fallback:** highest rated segments that fit the time (unrated ones after rated ones, labeled "New"), no "why" lines, with the tape "Picked by rating, the model did not answer" from the mockup.
- **Save this outline:** confirm before save; demo saves go in the same browser store as Block 4.
- **Copy as script (MUST 17):** the small stamp beside "Save this outline" copies the outline to the clipboard and offers a `.md` download (invite line, each segment in order with title, minutes, full text and why, each gap as "To write: <topic>", then the total). If the clipboard is blocked, the note says so and offers the download. Built by code, no model.
- **Golden set:** 6 invites against Dana's fixture with expected properties (fits time, no unknown ids, at least one gap on the no-fit invite, injection line ignored). A script runs it on demand, with live calls; it is not part of `npm test`.

Carry-ins: make the sample draft (`demo/riverside-sample-draft.md`) fuller so the segments read as real minutes (aim for about 15 to 20 minutes total, all invented). Run `aws amplifygen3 local run` in the background if you need it (it holds the shell). Leave the checklist line "First live global. Nova call from the deployed app" unticked; it closes at deploy.

File allowlist: `.kiro/specs/5-build/**`, `app/**`, `components/**`, `lib/**`, `server/**`, `public/**`, `tests/**`, `scripts/**`, `demo/**` (invented content only), `contract/fixtures/ugly/**` (new pick cases only), `KIRO-NOTES.md`, `docs/ARTICLE-NOTES.md`, `docs/COSTS.md`, `CHECKLIST.md` (tick boxes only), `docs/current-block.md`, `screenshots/block-5/**`, `package-lock.json` only if npm changes it by itself, git metadata.

Read only: `design/**`, `migrations/**`, `contract/*.js`, `package.json` dependencies (no new dependency this block).

Must not appear in the diff: database saves, sign-in, rate limiting beyond the floor, deploys, new dependencies, any change under `design/` or `migrations/`.

**Floor for the model route (same as Block 4):** input caps checked on the server; candidate text only inside data tags; one model call per build, a timeout, no retry loop; no talk or invite text in logs (counts and reason codes only); AWS access only from the server; every live call logged in `docs/COSTS.md`. The in-process call cap applies to `/api/pick` too.

Model call budget: at most 30 live calls for this block (golden set runs included), each logged. Tests use recorded replies, never live calls.

Test budget: the M2 verifier (every failure path, fence strip, object-only picks and gaps, the 8-word quote check, the 120 and 60 character caps), fit and trim, the fallback order (rated, then "New"), candidates with `onlyTalkId`, and the Copy as script text. Each new test file shown red once. Screenshots: Build with an edited invite, the fallback state and a no-fit invite, against `invite.html` at 390px and 1440px, JPEG.

Done when: an edited invite builds a verified outline from Dana's segments with a "why" on each pick, honest gaps and a correct pencil sum; the fallback shows when the reply is bad; Copy as script produces the text above; the golden set passes at least 5 of 6 with a live run recorded; lint, tests and build pass in CI; the reviewer agent says PASS.
