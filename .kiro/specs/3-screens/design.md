# Block 3 design: static corkboard screens from the mockup, against fixtures

Implements `requirements.md` (R1 to R13, B-1 to B-16). Steps run in the order Shara set: shell, Memory, Segment, Build. The look is `design/studio-mockup/CalliopeClewStudio.html`, ported like for like. Every fact below about the mockup was read from that file (base64 stripped) on Dec 31.

## 0. Rulings applied, open points, and what I found

**Rulings applied (Shara, Dec 31):** Edge headless, no Playwright, no new package; remove `eslint-config-next`, add nothing; the mock wins for decorative rotations and the 14px stub line; 7 gigs come from the data; the picker and pager cover all live segments grouped by talk, retired ones by URL only; hidden `h1`; no "5/5" hover, hidden label for screen readers; mobile tabs kept; render test by compiling with `typescript`; five client files; cork check first; build order shell, Memory, Segment, Build; `.gitattributes` `eol=lf`; CI guard for `AGENTS.md`; `npm run build` in CI; relative README links; a sixth client file is allowed only if `Cork.png` does not match.

**Findings from the design read (no code written yet):**
1. **Cork check, preliminary.** I ran the mockup's canvas code in Edge and compared its 650×650 tile with `Materials/Cork.png`. The files are not byte-identical: 390,848 of 422,500 pixels differ, mean 6.0 on a 0 to 765 scale. Averaged over 10×10 blocks the difference is 1.13 of 255 (max 3.3), and the mean brightness is 125.7 against 126.8. Same chips and pores, different per-pixel noise. **Verdict: use `Cork.png` (no sixth client file)**, and make the final call at the 1440px screenshot (R1.4). If the side-by-side shows a visible difference, I port the seeded canvas and say so.
2. **The reviewer agent has no shell.** I asked it to run `node -v`. It answered "NO SHELL" and listed `read_file`, `load_resource`, `tool_call`, `report_progress`. So I run every command and write the output into `KIRO-NOTES.md` and `screenshots/block-3/RESULTS.md`, and the reviewer reads those files and the PNGs (section 9).
3. **The mockup already has an `h1` on Build and Memory.** "Your outline" and "The Memory" are `h1`s, but they come after the sticky notes' `h2`s in the DOM, so heading order would start at `h2`. Refinement of R3.8 and R4.6: both pages get a visually hidden `h1` ("Build a talk", "The Memory") first in `main`, and the visible tape title keeps the mock's look as an `h2` with the same class as the mock's `h1` rule. Segment keeps the segment title as its `h1` (nothing precedes it). **R4.6 says the Memory `h1` is "The Memory"; it still is, only hidden, and the visible tape is the `h2`.** Needs Shara's OK (open point A).
4. **The stray period.** The mock writes `<b>2.</b>` inside a flex row (`.row a{display:flex}`), and on mobile the period wraps under the number. Fix: the number and its period sit in one `<b class="num">` with `white-space:nowrap; flex:none`.
5. **The mock's ticket shows `<b>5/5</b>` as red text** (`.reaction`), not only on hover. R6.3 bans it everywhere. The stub will show a tally mark plus the hidden label, then the note.
6. **Stub numbers.** The mock computes `No. 0148` + (6 minus position, newest first), so the newest is 01486 and the oldest 01481. With 7 gigs I keep the style: number = 1480 + chronological rank (oldest = 1), padded to five digits, so Fresno is 01487 (open point B).
7. **Segments belong to versions, not talks.** `segment.versionId` → `version.talkId`. Live segments for Dana: `seg-001` to `seg-007`, `seg-009` (talk-001, 8) and `seg-101` to `seg-103` (talk-002, 3), 11 in all. Retired: `seg-008`, `seg-010`, `seg-011`.
8. **"5/5" also hides inside "4.5/5".** The mock's stats line reads "4.5/5 average". The test bans the substring `/5`, so the line reads "4.5 average", with "out of 5" in a hidden span.

**Open points for Shara:** A. hidden `h1` refinement (finding 3). B. stub numbering (finding 6). C. plain `<a>` links instead of `next/link` (section 3). D. the segment picker reloads the page with `window.location` instead of `useRouter` (section 3).

## 1. What gets built, file by file

**New (all Block 3):**

| File | Job | Client |
|---|---|---|
| `app/layout.tsx` | fonts, cork background, `lang`, one `<body>`; replaces the placeholder | no |
| `app/globals.css` | the mockup CSS, ported (section 2) | n/a |
| `app/page.tsx` | Build a talk page: loads the model, renders `Shell` and `BuildScreen` | no |
| `app/memory/page.tsx` | Memory page | no |
| `app/segments/page.tsx` | redirects to the first live segment, or shows the empty state | no |
| `app/segments/[id]/page.tsx` | Segment page, `generateStaticParams` over every segment id (live and retired), `dynamicParams = false` | no |
| `app/not-found.tsx` | written "not found" page in the shell, with a link back | no |
| `components/Shell.tsx` | header, wordmark, motto, demo ribbon, footer tape; wraps the page in the `NotBuiltPanel` | no |
| `components/NavMenu.tsx` | hamburger button and the nav tape, open state, `aria-expanded` | **yes (1)** |
| `components/NotBuiltPanel.tsx` | the one `<dialog>` in the mock's paper and stamp materials, with a context that opens it | **yes (2)** |
| `components/NotBuiltButton.tsx` | a real button that opens the panel with a title and a plain-words line | **yes (3)** |
| `components/MemoryBoard.tsx` | search, Date and Audience selects, Reset, count tag, ticket list | **yes (4)** |
| `components/SegmentViewer.tsx` | picker, Front and Back tabs, pager, wrapper for the two cards | **yes (5)** |
| `components/BuildScreen.tsx` | Build page body from a model | no |
| `components/MemoryScreen.tsx` | Memory page body (aside, tape, board) | no |
| `components/SegmentScreen.tsx` | Segment page body | no |
| `components/InviteNote.tsx` | yellow sticky note with the invite and a "Build it" stamp | no |
| `components/MinutesCard.tsx` | "23 of 25 min", hatched bar, "2 min remaining" | no |
| `components/GapCard.tsx` | dashed gap card with "Gap:" announcement and "Add a segment" | no |
| `components/OutlineCard.tsx` | numbered row: title, tally, minutes, "Why this one" | no |
| `components/PencilSum.tsx` | "4 + 6 + 5 + 3 + 5 = 23 min" | no |
| `components/Tally.tsx` | tally mark from a whole rating, hidden "<n> of 5" label, or "New" | no |
| `components/Ticket.tsx` | one gig stub on the rope | no |
| `components/SegmentCard.tsx` | front card: title, paragraphs, stats line | no |
| `components/UsageCard.tsx` | back card: used in these talks, sources, "Add a source" | no |
| `components/EmptyState.tsx` | the written empty and error states (R8) | no |
| `lib/ui/model.ts` | `buildModel(exportFile, invite)`: validates with `contract/`, returns `{ok, model}` or `{ok:false, problems}`; all derived numbers | n/a |
| `lib/ui/tally.ts` | average of ratings, whole-number mark (round half up), words | n/a |
| `lib/ui/dates.ts` | `"2026-11-12"` to `"Nov 12"` from the string only, newest-first sort, stub number | n/a |
| `lib/ui/demo.ts` | imports the two fixture JSON files and calls `buildModel`; used by pages only | n/a |
| `public/fonts/*`, `public/materials/*` | copies of the mock's fonts (plus OFL texts) and materials; plus new `one.svg`, `two.svg`, `three.svg` | n/a |
| `scripts/screenshots.mjs` | section 8 | n/a |
| `tests/render.test.mjs` | T-1, section 7 | n/a |
| `screenshots/block-3/*.png`, `RESULTS.md` | 7 side-by-side images and the run output | n/a |

Five client files, as approved: `NavMenu`, `NotBuiltPanel`, `NotBuiltButton`, `MemoryBoard`, `SegmentViewer`. `Ticket` and the other components used inside them are plain components with no `'use client'` of their own.

**Edited:** `package.json` and lockfile (remove `eslint-config-next`), `.gitattributes`, `.github/workflows/ci.yml`, `README.md` (two links), `CHECKLIST.md` (ticks), `KIRO-NOTES.md`, `docs/ARTICLE-NOTES.md`, `docs/current-block.md` only if Claude has not.

**Not touched:** `design/`, `contract/`, `demo/`, `migrations/`, `docs/prd.md`, `docs/DECISIONS.md`, `AGENTS.md`. `next.config.ts` stays as is (it is not on the block's allowlist).

## 2. Fonts, materials, cork and the CSS port (R1)

- **Fonts:** five `@font-face` rules, in the mock's order: Caveat (variable, 400 to 700), Courier Prime 700 and 400, Kalam 700 and 400, each pointing at `/fonts/<file>.ttf` with `font-display: swap`. The three OFL texts are copied beside the fonts; the mock embeds the license text in a CSS comment, which I do not carry into the CSS.
- **Materials:** the twelve SVGs are copied unchanged. In the CSS, `:root{--brass:url(/materials/brass.svg);…}`. Task 2 decodes each of the mock's twelve data URIs and compares its hash with the matching file in `Materials/`. If any differ, I stop and say which.
- **Cork:** `html{background: radial-gradient(ellipse at 28% 18%,#ffdc9714,#43190240 95%), url(/materials/Cork.png) 0 0/530px 530px}` and `body{background:transparent}`, exactly the values the mock's script sets.
- **The port:** the mock has one `<style>` block with two parts (the first part is the base rules, the second overrides them). I keep both, in order, in one file. I extract it with a throwaway script (not committed), then read the diff against the mock to confirm only these edits exist:
  1. `url(data:…)` becomes `/fonts/…` or `/materials/…`.
  2. The OFL comment blob is dropped.
  3. `.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}` is added (visually hidden text).
  4. `.tally` gets `display:inline-block` (it was a `button`; it is now a `span`) and `.tally:hover,.tally:focus-visible,.tally.show{color:red;background:none}` is removed (no hover swap).
  5. `.row .num{flex:none;white-space:nowrap}` (the stray period fix).
  6. `.reaction .tally{background-size:32px;width:42px;min-height:28px;vertical-align:middle}` (tally in the stub; tuned against the screenshot).
  7. `h2.title-tape` shares the mock's `h1` rule (finding 3): the selector `h1` becomes `h1,.title-tape`.
  8. Selectors that targeted the mock's ids (`#brand`, `#demo`, `#menu`, `#tickets`, `#actions`, `#builder`, `#side`, `#message`, `#confirmSave`) keep their ids in the markup, so the CSS text stays unchanged.
- **Layout:** `main{display:grid;grid-template-columns:31% minmax(0,1fr)}` and the three mobile media queries (1180, 1080, 980, 850px) are ported as they are.

## 3. Routes, data and components (R2)

- **Data flow:** `lib/ui/demo.ts` imports `demo/dana-okafor.json` and `demo/sample-invite.json` (`resolveJsonModule` is already on), calls `buildModel`, and the page gets `{ok:true, model}` or `{ok:false, problems}`. A failure renders `EmptyState kind="error"` with a written message and no stack trace or data in it.
- **Model fields** (all derived, none invented): `owner.displayName`; `invite` (event, audience, timeOfDay, minutes); `outline` (picks with segment title, minutes, `why`, rounded rating or null, plus gaps and total); `gigs` sorted newest first (id, venue, date text, minutes, audience, rating, note, stub number); `segments` live grouped by talk (for the picker), with a `retired` lookup; per segment: paragraphs, minutes, used-in gigs with ratings, average, sources, position and count among live segments.
- **Rating rules:** a segment's average is the mean of its non-null `segmentRatings`; the tally mark is that mean rounded half up; no non-null ratings means "New" on Build and "Unrated" on the front card. A used-but-unrated gig row on the back card shows "No rating". Build's cards should show tallies 5, 5, 4, 4, 5 (the Block 2 fixture check).
- **Dates:** `"2026-11-12"` is split on `-`, looked up in a month table, and shown as "Nov 12". Sorting compares the strings. No `Date` object is created (B-16).
- **Links:** plain `<a href>` everywhere, not `next/link`. The site is static and small, the cards are already cached, and plain anchors keep the render test free of Next's router. (Open point C.)
- **The picker:** a `<select>` whose `onChange` sets `window.location.href`. `useRouter` would throw outside the router in the render test. (Open point D.)
- **Retired segment URL:** renders the same cards with a "Retired" tag under the stats line, the picker showing none selected, and no pager.
- **`/segments/[id]`:** `generateStaticParams` returns every segment id, and `dynamicParams = false` sends anything else to `app/not-found.tsx`.
- **Not built yet (R7):** `NotBuiltPanel` wraps the shell and exposes `open({title, body})` through context. `NotBuiltButton` takes the control's label and a one-line body, for example "Saving an outline arrives in a later block. Nothing was saved." The dialog is the native `<dialog>` opened with `showModal()`, so it traps focus, closes on Escape and returns focus to the button. Close buttons are real buttons. The dialog uses the mock's `dialog` and `.line` styles and the "Confirm" button style for its single action ("Got it").
- **Empty states (R8):** `EmptyState` takes `kind`: `no-talks`, `no-gigs`, `no-segments`, `not-found`, `error`. Each has its written sentence and one link or panel button. `buildModel` sets `talks`, `gigs` and `segments` counts so each screen picks its own state.

## 4. Shell and navigation (R1.5 to R1.8)

- `Shell` renders `<header>`, the page children, `<footer>`, and wraps them in `NotBuiltPanel`. It takes `current` ("build", "memory", "segments") so the server sets `aria-current`; no `usePathname`.
- Header children in the mock's order: `#brand` link to `/`, `.motto`, `NavMenu` (hamburger `#menu` and `<nav>`), `#demo` with "Demo mode, sample speaker" and `<br>` and the owner's display name.
- `NavMenu` links: Build a talk `/`, The Memory `/memory`, Segments (first live segment id, or `/segments` when none), and "Add a talk" as a `NotBuiltButton` styled as a nav link.
- Footer: "Export my data" and "Sign in" as `NotBuiltButton`s, "About" as a link to `https://clewlabs.org` with `target="_blank"` and `rel="noopener"`.
- Landmarks: `header`, `nav`, `main`, `footer`. The hidden `h1` sits first in `main` on Build and Memory.

## 5. The three screens (R3 to R5)

Markup follows the mock's, element for element and class for class.

**Build** (`BuildScreen`): `<aside id="side">` with `InviteNote` (`paper note pin`), `MinutesCard` (`paper pin`, `.bar` with width `total/minutes` as a percent, "N min remaining" in `<strong>`), and `GapCard` (`paper pin gap`, `h3` text "Nothing on <topic lowercased> yet." and the "Add a segment" button). `<section id="builder">` holds the title tape `h2.title-tape` "Your outline", one `OutlineCard` per pick (`paper row`: `<a href="/segments/<id>"><b class="num">1.</b><strong>title</strong></a>`, `Tally`, `<span>N min</span>`, `<small><b>Why this one</b> · why</small>`), and `#actions` with `PencilSum`, the "Save this outline" stamp, the "Copy as script" stamp (smaller), and the pencil link "or download .md", all `NotBuiltButton`s. The gap card announces "Gap: nothing on giving feedback yet." with an `aria-label`. The gap text lowercases only the first letter of the stored topic ("Giving feedback" becomes "giving feedback").
- The mock's `#message` status area stays empty (`role="status"`); nothing saves.

**Memory** (`MemoryScreen`, `MemoryBoard`): `<aside>` with the search note (`<input type="search" aria-label="Search talks">`) and the filter paper (Date, Audience, Reset). `<section>` with the title tape `h2.title-tape` "The Memory", the count tag (`role="status"`), the "Log a gig" tape button, and `#tickets`. Options are built from the gigs' dates and audiences. Search matches the joined venue, date text, audience and note, lowercase, as the mock does. Each `Ticket` is `div.ticket > div.stub` with `h3` venue, `<p>` "Nov 12 · 25 min · New supervisors", `<p class="reaction">` with the tally and the note, and `<small>No. 01487</small>`. Empty gigs give one blank stub (R8.2).

**Segment** (`SegmentScreen`, `SegmentViewer`): `div.detail` with `.dhead` ("← Back to outline" link and the labelled picker with `<optgroup>` per talk title), `.tabs` (two buttons, `aria-pressed`), `.pair` with the front `article.paper.pin` (`h1` title, one `<p>` per stored paragraph, `.stats`), `.flip`, and the back `.paper.reverse` (`h2` "Used in these talks", `.entry` rows, `h3` "Sources", sources with title, citation and "checked <date>", "Add a source" button). `.pager` with Previous, "i of n" and Next. The tab state toggles the `back` class on `.pair`. `SegmentViewer` receives the two cards as `children`/props rendered on the server.

## 6. Tally marks (R6)

- `Tally` takes `rating: number | null` (whole). `null` returns the text "New". Otherwise `<span class="tally t{n}"><span class="sr">{n} of 5</span></span>`. The hidden text is the only accessible name (no `role` or `aria-label`), so screen readers read it once.
- CSS: `.tally` keeps the mock's `background:var(--tally) center/46px no-repeat`; `.t4{background-image:var(--four)}`; new `.t1`, `.t2`, `.t3` use `--one`, `--two`, `--three`.
- **New SVGs:** the mock's `tally.svg` (five) draws four verticals `M11 7L6 32 M24 4L18 30 M36 6L31 31 M48 4L43 29` and a diagonal `M2 28L56 3`, `stroke="#b82b16" stroke-width="3" stroke-linecap="round"`, viewBox `0 0 62 36`. `four.svg` is the same without the diagonal. I write `three.svg`, `two.svg` and `one.svg` as the first three, two and one verticals of that path set, same viewBox, stroke and width, leave out the `<metadata>` C2PA blob, and compare all five on one test page in Edge before relying on them. They go in `public/materials/`, not `design/`.

## 7. Test T-1 (R12)

`tests/render.test.mjs`, one file, budget from the PRD row.

1. `typescript` (already pinned 5.9.3) creates a program over `components/**`, `lib/ui/model.ts`, `tally.ts`, `dates.ts` and the `contract/*.js` they import, with `allowJs`, `jsx: react-jsx`, `module: commonjs`, `moduleResolution: node10`, `target: es2020`, and emits to `node_modules/.cache/calliope-render-test/` (inside `node_modules` so `react` resolves and git ignores it). A `package.json` with `{"type":"commonjs"}` goes in that folder. Type errors are not checked here (`next build` does that); syntax errors fail the test.
2. The test `require`s the emitted `Shell`, `BuildScreen`, `MemoryScreen`, `SegmentScreen`, `EmptyState` and `lib/ui/model`, builds the model from `demo/dana-okafor.json` and `sample-invite.json`, and renders with `react-dom/server` `renderToStaticMarkup`.
3. **Asserts** for the Dana model: nothing throws; the combined HTML has no `/5`; Build has five `paper row` cards, the text "23 min", "Nothing on giving feedback yet." and tallies 5, 5, 4, 4, 5; Memory has 7 tickets, Fresno Library (2026-11-12) is first, Riverside Garden Club (2026-07-18) is fifth and Santa Barbara Library (2026-05-02) is last, and the tape says "7 gigs · newest first"; Segment `seg-001` contains its exact stored text, and a retired segment renders with "Retired". Shell contains the demo ribbon, the About link and all five nav labels.
4. **Zero talks:** the model from `contract/fixtures/ugly/01-zero-talks.json` renders all three screens with their written empty sentences (R8), none blank.
5. **Red once:** temporarily make `PencilSum` print the wrong total, see the named failure, restore, see green. Recorded in `KIRO-NOTES.md`.
6. Risks: (a) `tsc` emit of `.js` files that use `export` needs `allowJs` with CJS output; I check that on the first run. (b) If `react-dom/server` needs a flag for the server-component style files (none use server-only APIs), I keep the components free of `next/*` imports. Fallback if the compile path fails: the test runs `next build` and reads `.next/server/app/*.html`, which needs a build before `npm test` (CI already builds first).

## 8. Screenshots (R11)

`scripts/screenshots.mjs`, Node 24 only (built-in `WebSocket`, `fetch`, `child_process`), no package.

1. Find Edge at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` (or `EDGE_PATH` if set, a path, not a secret). Not found: print a message and exit 1 (R11.5).
2. Start `next start` on a fixed local port from the existing build, poll `http://localhost:3123/` with a timeout (try/catch), and stop it at the end (`taskkill /T /F` on Windows).
3. Start Edge with `--headless=new --remote-debugging-port=9333 --disable-gpu` and talk to it over the DevTools WebSocket: `Emulation.setDeviceMetricsOverride` (width 390 or 1440, a tall height), `Page.navigate`, wait for load and `document.fonts.ready`, read `document.documentElement.scrollHeight`, resize to that height, `Page.captureScreenshot`.
4. **Mock side:** `file:///…/design/studio-mockup/CalliopeClewStudio.html#build`, `#memory`, `#segment0`. For the 390px back card, `Runtime.evaluate` clicks the second `.tabs button`. **Build side:** `/`, `/memory`, `/segments/seg-001`, with the same click on our "Back · Usage" button.
5. Save the 14 single shots to `node_modules/.cache/` (not committed) and build a comparison page per pair: two `<img>` side by side with captions "Mock" and "Build", screenshot it to `screenshots/block-3/<screen>-<width>.png`. Seven committed images: `build-390`, `build-1440`, `memory-390`, `memory-1440`, `segment-390`, `segment-1440`, `segment-back-390`.
6. It prints one line per image (path, width, height) and writes the same lines to `screenshots/block-3/RESULTS.md` with the date and the Edge version. It takes no input and no secret, and makes requests only to `localhost`.
7. The committed `design/studio-mockup/Screens/*.png` stay as the reference; I look at them too (1440×900 viewport crops).

## 9. CI, build and verification (R10, R13)

- `ci.yml` steps after `npm ci`: `npm run lint`, `npm run build`, a guard step `git diff --exit-code -- AGENTS.md`, then `npm test`. Every guard red once: a throwaway commit adds `echo x >> AGENTS.md` before the guard step and CI fails there; reverted and green. The draft PR opens right after the first push that contains the CI change.
- **Removing `eslint-config-next`:** `npm uninstall eslint-config-next` with the exact pins kept, then `npm ci`, `npm ls`, lint, test, build, and the `ERESOLVE` line gone (recorded).
- **Reviewer without a shell:** I run `npm ci`, `npm run lint`, `npm test`, `npm run build`, `node scripts/check-job-lines.mjs`, `git diff --name-only origin/main...HEAD` and `git diff --stat origin/main...HEAD -- design contract demo migrations`, and write the output in `KIRO-NOTES.md`. The reviewer is told to read `KIRO-NOTES.md`, `screenshots/block-3/RESULTS.md` and the seven PNGs. Its PASS is marked "provisional: output supplied, not run by the reviewer" in the PR.
- **README:** the Status line's `CHECKLIST.md` and `docs/prd.md` become relative Markdown links. Nothing else changes.

## 10. Order of work and commits

1. **Plumbing:** `.gitattributes`, remove `eslint-config-next`, CI build and guard steps, push, open the draft PR, red-once on the guard.
2. **Assets and shell:** cork check, copy fonts and materials, hash-compare the data URIs, draw the three tally SVGs and check them, port the CSS, `layout.tsx`, `Shell`, `NavMenu`, `NotBuiltPanel`, `NotBuiltButton`, `not-found.tsx`.
3. **Model and helpers:** `lib/ui/*`, `demo.ts`.
4. **Memory** (the simplest screen), T-1 created and proved red once here.
5. **Screenshot script**, first Memory pair at 390 and 1440.
6. **Segment**, then **Build**, each extending T-1 and adding its pairs.
7. **Empty and error states**, the zero-talks render assertions.
8. **README links, notes, checklist ticks, reviewer, PR ready.** Ticks: "Build a talk screen matches the mockup", "The Memory screen matches the mockup", "Segment detail screen matches the mockup", "Side-by-side screenshots pass, desktop and mobile", each only when its images show it.

Each step ends with lint, the tests for touched files, and one commit; a full `npm test` and `npm run build` once before each push.

## 11. Risks and unknowns

- **Cork:** near-identical tile, not identical; decided at the screenshot (finding 1).
- **Pixel match:** "like for like" will differ where data differs (7 gigs, Dana's real segment text, the tally in the stub, the fixed period, a hidden `h1`). Each known difference goes in `RESULTS.md`; anything else I find is fixed, not excused.
- **Fonts:** the mock's fallback stack is `'Courier New',monospace` under Courier Prime; `font-display: swap` may change the first paint. The screenshot waits for `document.fonts.ready`.
- **tsc emit in the render test:** section 7 risk (a); first thing tested in step 4.
- **Edge version drift:** recorded in `RESULTS.md`.
- **`useState` in client files under `renderToStaticMarkup`:** fine (no effects run).
- **Segment `h1` in `.pair h1{background:none;filter:none}`:** kept as in the mock.
- **Amplify build:** Node 24 and `next build` as in Block 2; no new config.

## 12. Out of scope (unchanged from requirements)

Model calls and routes, readers, Add a talk, Log a gig, What changed and the invite editor, saving, sign-in, export logic, loading, fallback and error states that belong to Block 5, the return nudge and backfill, deploys, any change under `design/`, `contract/`, `demo/` or `migrations/`.
