# Block 6 design: The Memory
Implements `requirements.md` (approved Jan 1). Tier: **Working**. New logic is plain JS with JSDoc (so `node --test` imports it without a compile step); screens are TSX. Every file starts with a one-line `Job:` comment and does one job. The gap fix (R1) is already built and recorded.
## 1. Decisions made while designing (please read)
1. **`dismissed` is not part of the export.** Dismissed nudges live in the browser key as their own list (`dismissed: [outlineId]`). `mergeAdditions` never adds it to the export, so `validateExportFile` never sees it. `sources` joins the merged lists (it is an export list).
2. **The contract cannot check the new links, so the save code does.** `contract/refs.js` is read only and does not look at `gig.outlineId` or `segment.replacesSegmentId`. `saveGig` refuses an `outlineId` that is not in the merged outlines, and `saveProposal` only ever writes a `replacesSegmentId` that it got from the previous version of the same talk. The database foreign keys are the backstop.
3. **"Unchanged text" means identical to this segment's own text.** The history of a segment is its own ratings plus those of every segment up its `replacesSegmentId` chain, stopping at the first ancestor whose text differs from this segment's text. That ancestor, if any, is the "Earlier wording", and its own carried history gives the numbers shown there. A chain that loops or runs past 50 links stops quietly.
4. **Matching a new version to the old one uses the previous version of the same talk only,** with `matchVersions` from Block 4 (the What changed rule). Retired segments of that version can match too, so a retired segment's history is not lost.
5. **The nudge sits in the Memory branch of `SavedScreen` only** (Shara's change: the judge path opens clean), above the title tape of the board. It reads the merged data, the dismissed list and `todayIso()` after mount, so the server HTML never shows it.
6. **The Log a gig form lists every live segment of the chosen talk,** with the outline's picks pre-marked. So the speaker can add a segment they gave but the model did not pick. Picks from another talk sit in a separate list that says they are not rated here.
7. **`GigView.date` is the stored date,** and the Date filter's `value` is that stored date. The label is the short date, with the year added only when two different years share a month and day. `shortDate` moves into one JS file, `lib/short-date.js` (a small named refactor, Shara's ruling), and `lib/ui/dates.ts` re-exports it, so the month names exist once.
8. **Swap reuses the fallback order.** The options are sorted by calling `fallbackPicks` with a very large slot, so "rated first, then New" is written once.
9. **A small `TallyPick` component draws the five tally buttons** from the mockup's own SVG strokes, and the Log a gig preview ticket reuses Block 3's `Ticket`.
10. **The ugly manifest test learns one new outcome:** an `ExportFile` case may be `invalid` with listed error codes (needed for a bad `eventDate`).
## 2. File map
```
migrations/<ts>_outline_event_date_and_gig_outline.sql     outline.event_date, unique (id, owner_id); gig.outline_id and its foreign key
migrations/<ts>_segment_replaces_segment.sql               segment.replaces_segment_id and its foreign key
contract/gig.js, segment.js, outline.js, fields.js         the three optional fields, listed in the registry
contract/fixtures/ugly/19 to 22                            gig linked to an outline, outline with eventDate, segment replacing another, bad eventDate
lib/history.js        ratings and gigs carried up a segment's replaces chain; the "earlier wording"
lib/gig-form.js       the Log a gig form: blank, from an outline, the checks, the rows to save
lib/nudge.js          the return nudge rule
lib/swap.js           the Swap options and the swapped row
lib/links.js          split a citation into text and https links
lib/short-date.js     shortDate, the one copy of the month names (re-exported by lib/ui/dates.ts)
lib/memory-filter.js  the Date filter's options and match
lib/candidates.js     (edit) average and gigs come from history.js
lib/demo-store.js     (edit) sources and dismissed; saveGig, saveSource, dismissNudge, todayIso; saveOutline takes eventDate; saveProposal sets replaces
lib/ui/model.ts       (edit) history, GigView.date, the earlier wording, source titles
components/TallyPick.tsx        five tally buttons, aria-pressed
components/LogGig.tsx           the Log a gig screen (client)
components/LogGigRows.tsx       the per-segment rows and the other-talk list
components/ReturnNudge.tsx      the tag-tape note with Log it and x
components/AddSource.tsx        the Add a source form and its confirm
components/UsageCard.tsx        (edit) sources with titles and links, Add a source, "Earlier wording"
components/OutlineCard.tsx      (edit) Swap link and its radio list
components/OutlineStamps.tsx    (edit) the event date in the Save dialog, the How did it go? stamp
components/BuildScreen.tsx      (edit) Swap, the saved outline id
components/MemoryBoard.tsx      (edit) Log a gig link, the Date filter by stored date
components/SavedScreen.tsx      (edit) the nudge, and a refresh for the segment screen
components/SegmentScreen.tsx    (edit) passes the refresh down
components/EmptyState.tsx       (edit) the no-gigs Log a gig link
app/memory/log/page.tsx         the Log a gig page (server shell)
scripts/drive-memory.mjs        a copy of drive-build.mjs with the Memory scenarios
demo/dana-okafor.json           (edit) eventDate on the sample outline
tests/                          see section 12
```
## 3. Contract, fields and migrations (R2)
- `gig.js`: `FIELDS` gains `outlineId`, **not** required; when present and not null it is a string of 1 to 64 characters (`checkString`). `segment.js`: `replacesSegmentId`, same rule. `outline.js`: `eventDate`, not required; when present and not null `checkDate` (a real `YYYY-MM-DD`, error `BAD_DATE` or `NOT_STRING`).
- `fields.js`: `Gig.fields` += `outlineId`, `Segment.fields` += `replacesSegmentId`, `Outline.fields` += `eventDate`. `tests/sql-columns.test.mjs` then proves each has a column (`outline_id`, `replaces_segment_id`, `event_date`).
- **Migration (a)** `..._outline_event_date_and_gig_outline.sql`:
```sql
-- Job: Let an outline carry the date of its event, and let a gig name the outline it was built from.
alter table public.outline add column event_date date;
alter table public.outline add constraint outline_id_owner_key unique (id, owner_id);
alter table public.gig add column outline_id uuid;
alter table public.gig add constraint gig_outline_fkey foreign key (outline_id, owner_id)
  references public.outline (id, owner_id) on delete set null (outline_id);
create index gig_outline_idx on public.gig (outline_id, owner_id);
```
- **Migration (b)** `..._segment_replaces_segment.sql`: `alter table public.segment add column replaces_segment_id uuid;`, a composite foreign key `(replaces_segment_id, owner_id)` to `public.segment (id, owner_id)` with `on delete set null (replaces_segment_id)`, and an index on `(replaces_segment_id, owner_id)` (the lint flags an unindexed foreign key). Row level security and grants already cover the new columns.
- Both are made with `aws amplifygen3 local migration create`, applied by `local run` started in the background, and checked as in Block 4: `migration list` none pending; `information_schema` nullable; the constraints in `pg_constraint`; in a rolled-back transaction a gig with a real outline inserts, one naming a missing outline is refused, and deleting the outline leaves the gig with `outline_id` null and `owner_id` intact (the partial `set null` is a Postgres 15 feature; the local stack is Postgres 17, and I will show its version); a segment replacing a missing segment is refused; `local db lint` shows only the `usage_counter` warning. If the stack will not start, the migrations are reported unverified.
- **Ugly cases** (manifest entries, checked facts; small exports built by a throwaway script and committed as JSON): 19 a valid export with a gig whose `outlineId` names an outline in the export; 20 a valid export with an outline that has `eventDate` `2026-12-05`; 21 a valid export with a segment whose `replacesSegmentId` names another segment; 22 an export with an outline whose `eventDate` is `2026-13-45`, outcome `invalid` with the error `BAD_DATE`.
## 4. The demo store (R3)
`lib/demo-store.js`. The stored object is `{ v: 1, talks, versions, paragraphs, segments, gigs, segmentRatings, outlines, sources, dismissed }`.
- `KEYS` (the merged export lists) gains `sources`. `REQUIRED_KEYS` stays the six of Block 4, so data from Blocks 4 and 5 still loads; a missing `sources` or `dismissed` reads as `[]`. `dismissed` must be an array of strings or it counts as unreadable. `hasAdditions` also counts `dismissed`.
- `saveProposal` and `saveOutline` build `next` with `{ ...additions, v: 1, <changed lists> }`, so the new lists are carried. `saveProposal` now also sets `replacesSegmentId` (section 9). `saveOutline` takes an optional `eventDate`, validated as a real date before the write, and stored only when given.
- `saveGig({ storage, fixture, gig, ratings, clock, random })` makes `gig-n<hex>`, adds the gig and its rating rows (`{gigId, segmentId, rating|null}`), refuses an `outlineId` that is not in the merged outlines or a segment that is not in the gig's talk, validates the whole merged export, and writes once.
- `saveSource({ storage, fixture, segmentId, title, citation, checkedOn, random })` makes `src-n<hex>`, refuses an unknown segment, validates and writes once.
- `dismissNudge({ storage, fixture, outlineId })` adds the id once, with no export validation needed beyond the merged export being valid, and writes once.
- `todayIso(clock = () => new Date())` returns the Pacific date `YYYY-MM-DD` (`Intl.DateTimeFormat` with `timeZone: 'America/Los_Angeles'`, parts assembled in code). It is the only date read in the app.
- All four share the existing error codes (`UNREADABLE`, `INVALID`, `STORAGE`) and make no network call. `clearAdditions` is unchanged (it removes the whole key and the pick cache).
## 5. The Log a gig screen (R4, R5)
**`lib/gig-form.js`** (pure):
- `blankForm(data)`: venue, date, minutes, audience, note empty; `rating` null; `talkId` of the first talk; `used` empty; `outlineId` null.
- `formFromOutline(data, outlineId)`: the outline from `data.outlines`, or `null` when unknown. Venue is the invite's event (cut to 60), audience and minutes from the invite (minutes only when 1 to 240), `talkId` of the first pick that resolves, `outlineId` set. `used` pre-marks every pick of that talk's latest version as `{ used: true, rating: null }`, in the outline's order; `otherTalkPicks` lists the picks from other talks (titles only).
- `liveSegmentsOf(data, talkId)`: the talk's live segments (latest version, not retired) in export order, with their `versionId`.
- `checkGigForm(form, data, today)` returns `{ ok, errors, futureNote, gig, ratings }`. Rules of R4.2, error sentences in plain words ("Add the venue.", "That is not a real date.", "Minutes are a whole number from 1 to 240, or leave it blank."), blanks to `null`, the note trimmed. `futureNote` is "That date is in the future. You can log it after the gig." when the date is after `today` and never blocks. `gig` is `{ talkId, versionId, venue, date, minutes, audience, rating, note, outlineId? }` (`outlineId` only when set). `ratings` is one `{ segmentId, rating }` per used segment.
- `setStar(form, segmentId, n)`: a star marks used; the same star again clears the rating and keeps it used. `setUsed(form, segmentId, used)`: "Used, no rating" and "Not used".
**`components/LogGig.tsx`** (client): reads `?outline=` from `window.location.search` after mount; loads `loadMerged(sampleData, localStorage).data`; holds the form; the left rail previews the gig with Block 3's `Ticket` (a `GigView` built from the form); the right column is the `gig.html` structure: a `paper pin` with the two-column fields and the Talk and version `select`, "How did it land?" with a `TallyPick`, the note, "Each segment (optional)" through `LogGigRows`, the Save stamp. The date is an `<input type="date">`. Save runs `checkGigForm`, shows errors in the `.flag` style, and otherwise opens `ConfirmDialog` ("Save this gig at <venue> on <short date>, with <n> segments?" plus the demo line). The second press calls `saveGig`; success replaces the form with "Saved in this browser. Nothing left your device." and two links. An unknown outline id shows "We could not find that outline." above the blank form. Live regions announce errors and the save.
**`components/TallyPick.tsx`**: five buttons in `.pick`, each `aria-pressed`, `aria-label` "n of 5", the tally drawn with the mockup's strokes (`M6 4 Q5 18 7 32`, `M15 4 Q14 18 16 32`, `M24 4 Q23 18 25 32`, `M33 4 Q32 18 34 32`, `M2 26 Q22 16 44 8`; the first n are drawn).
**Entry points.** `MemoryBoard`'s tape and `EmptyState`'s no-gigs button become `<a href="/memory/log">`. `OutlineStamps` gets a "How did it go?" `<a className="stamp">` to `/memory/log?outline=<id>` once an outline is saved; the saved sample outline (`out-001`) shows it from the start (`BuildScreen` knows its id from the server model, `Model.outline.id`, one field added in `model.ts`).
## 6. Save this outline asks for a date (R6)
The confirm dialog in `OutlineStamps` gets an optional `<input type="date">` labelled "Date of the event (optional)". A bad value (a non-real date cannot be typed into a date input, but a browser without one accepts text) is refused with "That is not a real date." and nothing is saved. The value goes to `saveOutline` as `eventDate`.
## 7. The nudge (R7)
**`lib/nudge.js`** `nudgeFor(data, dismissed, today)` returns the outline (or `null`): outlines with a string `eventDate` earlier than `today` (plain string comparison of `YYYY-MM-DD`), with no gig whose `outlineId` equals its id, whose id is not in `dismissed`; the one with the earliest `eventDate` (ties by id).
**`components/ReturnNudge.tsx`** (client): after mount it loads the merged data and `dismissed` (through `loadAdditions`) and `todayIso()`; when `nudgeFor` returns an outline it draws `<div className="tag nudge" role="status">You gave <event> on <short date>. How did it land? <a>Log it</a> <button aria-label="Dismiss this note">x</button></div>`. "Log it" goes to `/memory/log?outline=<id>`. The x calls `dismissNudge` and removes the note. It is placed first in the Memory branch of `SavedScreen`.
**Fixture:** `demo/dana-okafor.json` gets `"eventDate": "2026-12-05"` on `out-001`, one line. The fixture tests must still pass, and a new assertion proves the sample outline triggers the nudge for a date after Dec 5 2026 and not on it.
## 8. Sources (R8)
**`lib/links.js`** `splitLinks(text)` returns `[{ text }, { text, href }]` pieces. A candidate is `https://` followed by non-space characters, matched case-insensitively for the scheme; trailing `.,;:!?)]}'"` is trimmed off the link and stays as text; the candidate is parsed with `new URL`, and it becomes a link only when `protocol === 'https:'`, the host is non-empty, and the text has no control characters. Everything else, including `http://`, `javascript:`, `data:`, `file:`, `mailto:`, `//host` and `https:/x`, stays in a text piece.
**`components/AddSource.tsx`**: the "Add a source" button (same style) opens an inline form in the back card: title (`maxLength` not set; checked to 60), "URL or citation" (1 to 280), "Date checked" (`type="date"`, default `todayIso()`). Errors under the field. Save opens `ConfirmDialog` ("Save this source for <segment title>?"). `saveSource` writes once and calls `onChanged()`; focus returns to the button.
**`components/UsageCard.tsx`**: each source shows `<strong>title</strong>` then the citation through `splitLinks` (`<a href rel="noopener noreferrer" target="_blank">`), then ", checked <date>". `model.ts` passes `title`, `citation` and `checkedText`. `SegmentScreen` and `SavedScreen` pass a refresh (`onChanged`) that re-reads the store and rebuilds the model.
## 9. Ratings, history and carry-over (R9, R10)
**`lib/history.js`** `createHistory(data)` builds once: `segmentById`, `ratingsBySegment`, and returns an object with:
- `chainOf(segmentId)`: the ids from this segment up its `replacesSegmentId` while each ancestor's text equals this segment's text; stops on a missing id, a repeat (loop) or 50 links; and `earlierId`, the first ancestor whose text differs (or `null`).
- `ratingRows(segmentId)`: every `segmentRatings` row of the ids in `chainOf`.
- `gigIds(segmentId)`: the unique gig ids of those rows.
- `earlier(segmentId)`: `{ id, title, ratings, gigs }` of the earlier wording using that segment's own `chainOf`, or `null`.
`lib/candidates.js` takes `average` and `gigs` from `ratingRows` and `gigIds`, so Build agrees with the screens. `lib/ui/model.ts` does the same for `used`, `averageText`, `mark`, `markOf` for outline picks, and gets `earlier` (`{ averageText, mark, gigs } | null`) on `SegmentView`. `UsageCard` draws "Earlier wording: <tally or No ratings> from N gigs" when `earlier` exists.
**`saveProposal`**: after the segment rows are built, `versionFor` gives the talk and its previous version; the previous version's segments (all of them) and the new ones go through `matchVersions` (`{id,title,text}` rows); each pair sets `replacesSegmentId = pair.old.id` on the new row. A new talk has no previous version and sets none. The whole export is validated before the write, as before. The pure matching is tested on Dana's fixture and on a saved draft.
**Effect on Build's candidates:** for Dana's data no `replacesSegmentId` exists, so nothing changes for the sample speaker; for a speaker who saves a second version, matching unchanged segments keep their average and gig count. I will record this in the recap as the change in Build's order you asked to see.
## 10. Swap (R11)
**`lib/swap.js`**: `swapOptions({ candidates, rows, index, minutes })` keeps the candidates that are not in `rows` and whose minutes are at most `minutes - total(rows) + rows[index].minutes`, then orders them with `fallbackPicks(options, Number.MAX_SAFE_INTEGER)`. `swapRow(rows, index, candidate)` replaces that row with `{ segmentId, title, minutes, average, why: 'Swapped in by you.' }` and keeps the others. `SWAP_WHY` is exported.
**UI**: `OutlineCard` gets a fourth `.ctl` button "Swap" (`aria-expanded`). It opens a `fieldset` of radio options under the card, each "<title> · <tally or New> · <n> min", with "Swap" and "Cancel" buttons and Escape to close. WHEN there are no options it says "Nothing else you own fits in the time left." `BuildScreen` builds the candidates once with `buildCandidates(data, { onlyTalkId: shown.invite.onlyTalkId })`, applies `swapRow`, recomputes the sum, announces "Swapped <old> for <new>.", and returns focus to that card's Swap button. The swapped pick saves, copies and downloads through the existing code with no change.
## 11. The Date filter and the Memory (R12, R9.3)
**`lib/memory-filter.js`**: `dateOptions(dates)` returns `[{ value, label }]` for the unique stored dates, newest first; `label` is "Mon D" and becomes "Mon D YYYY" when two unique dates share the same "Mon D". `matchesDate(gigDate, value)` is `value === '' || gigDate === value`. `GigView` gets `date`; `Model.dateOptions` becomes `Array<{ value, label }>`; `MemoryBoard` renders `<option value={o.value}>{o.label}</option>` and filters on `g.date`. The search text still uses the short date text so typing "Nov" keeps working.
## 12. Tests (budget from `current-block.md`), each new file shown red once
| File | Guards | Red run |
|---|---|---|
| `tests/gig-form.test.mjs` | blank form; from an outline (venue cut to 60, audience, minutes, pre-marked picks in order, another talk's picks listed, an unknown outline); stars, used and not used; every limit; blanks to null; the future-date line does not block; `saveGig` writes once and sends nothing, refuses an unknown outline or a cross-talk segment | change the minutes limit to 241 |
| `tests/nudge.test.mjs` | date passed, today, no date, a linked gig, dismissed, earliest first, ties; the sample outline on Dec 6 and on Dec 5 | make "passed" include today |
| `tests/history.test.mjs` | unchanged text carries ratings and gigs; changed text starts fresh and exposes the earlier wording; a three-link chain with a change in the middle; a loop; a missing ancestor; the candidate fields; `saveProposal` sets `replacesSegmentId` on a saved draft and none for a new talk | stop carrying on unchanged text |
| `tests/swap.test.mjs` | options fit the time left, skip outline members, rated before New, honor Only from, nothing fits, the swapped row and its fixed why | drop the fit check |
| `tests/links.test.mjs` | https only; `http`, `javascript`, `data`, `file`, `mailto`, no host, control characters, uppercase scheme, trailing punctuation, several links in one citation | allow `http` |
| `tests/memory-filter.test.mjs` | options by stored date, the year only on a collision, one option for one date, matching | match on the label |
| `tests/demo-store.test.mjs` (edit) | `saveSource`, `dismissNudge`, `todayIso` with an injected clock near midnight UTC, old data loads without `sources` and `dismissed` | drop the `sources` default |
| `tests/ugly-manifest.test.mjs` (edit), `tests/sql-columns.test.mjs`, `tests/fixtures.test.mjs` | cases 19 to 22 (including the new invalid branch), the three columns, the sample outline's `eventDate` | rename a file |
| `tests/render.test.mjs` (edit) | compiles the new screens and still finds the old ones | none new |
Live calls are never in tests.
## 13. The driver and the screenshots (R14)
`scripts/drive-memory.mjs` is a copy of `drive-build.mjs`: Node built-ins only, Edge over its debugging port, `/api/pick` intercepted unless `--live`, and a `pairs()` that shoots every width of the page while it is open and checks the width and the hamburger. Its mock table holds `{ file, hash }` so the locked mockup can open at `#memory` and `#segment0`. Scenarios: `mem-log-blank` and `mem-log-prefilled` (pairs against `gig.html`); `mem-log-save` (validation, the future line, the dialog, one write, no request, the new stub on the Memory, the new tally on the Segment and in the candidates the next Build sends); `mem-nudge` (shows for Dana's passed date, Log it prefills, dismissing stays dismissed after a reload, a linked gig ends it); `mem-outline-date` (the Save dialog's date); `mem-source` (add, confirm, shows with title, only https is a link, survives a reload; pair of the back card against the locked mockup's); `mem-versions` (save two versions of a talk, a matching unchanged segment keeps its ratings, a changed one shows "Earlier wording"); `mem-swap` (options fit, swap, the sum); `mem-date-filter` (two gigs on Nov 12 of different years give two options); `mem-keyboard` (tab order, 44px, Escape on each dialog); `mem-memory` (pair of the Memory with a new gig and the nudge against the locked mockup's Memory). JPEG pairs go to `screenshots/block-6/` at 390 and 1440 and every image is opened and compared; the differences from the mocks (the nudge, the new stub, the source title) are listed in the recap.
## 14. Build order (tasks.md will follow this)
1. The contract fields, `fields.js`, the migrations, their local proof, and ugly cases 19 to 22.
2. The pure modules with their tests: `history`, `nudge`, `links`, `swap`, `memory-filter`, `gig-form`.
3. The demo store: sources, dismissed, `saveGig`, `saveSource`, `dismissNudge`, `todayIso`, `eventDate`, `saveProposal` carry-over; `candidates.js` and `model.ts` on `history`.
4. The Log a gig screen, the entry points and "How did it go?", the Save dialog's date.
5. The nudge and Dana's fixture date.
6. Sources on the back card.
7. Swap, and the Date filter.
8. The driver, live checks, screenshots, the draft PR for CI, a11y, the reviewer agent, checklist ticks, notes.
## 15. Unverified until built
The migrations on the local stack (the partial `on delete set null (column)` on Postgres 17 and the unique constraint on `outline`); whether the carried ratings change any screen for Dana's own data (I expect none, since she has no replaces links); the Enter key on dialogs; the date input's behavior in browsers without one (a text fallback is checked by the same `checkGigForm`).
