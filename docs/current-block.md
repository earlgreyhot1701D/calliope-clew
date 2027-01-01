# Current block

**Block 4: Add a talk.** Tier: **Working**, with the rigor floor for the first model route. Prompt: `prompts/04-block4-add-talk.md`.

Scope (PRD G2 MUST 1 to 3 and 21, G5 M1, G6, G11 row 4), built on the approved mockup additions `design/mockup-additions/add.html` and `diff.html` (Shara approved both Jan 1):
- **Readers, in the browser:** .pptx (zip + XML with browser built-ins, no upload, max 20 MB and 200 slides, drop number-only boxes, keep notes longer than a slide number) and draft (paste or .md, split on blank lines and headings, max 100,000 characters). Either one alone is enough; both make one version with draft paragraphs first.
- **M1 split route** (`/api/split`): sends paragraph ids and text inside marked data tags to `global.amazon.nova-2-lite-v1:0`; gets back groups of paragraph ids and titles only.
- **Verifier** (`server/verify.js`, written from PRD G5, not copied from the spike): schema, every id exists, groups contiguous, no id twice or skipped, titles at most 60 characters, one counted code-fence strip. Any failure goes to the deterministic fallback (one segment per slide or heading) and the screen says so.
- **Confirm before save:** rename, merge with next, split here, read full text; segment text is built by code from stored paragraphs. Demo mode saves in this browser only and says so.
- **Versions and What changed:** same title makes a new version; a deterministic diff (added, removed, kept). No model.
- **Backfill (MUST 21):** "Given this before? Log those gigs" on the confirm step: venue and date rows, ratings optional, confirm before save.

File allowlist: `.kiro/specs/4-add-talk/**`, `app/**`, `components/**`, `lib/**`, `server/**`, `public/**`, `tests/**`, `scripts/**`, `demo/**` (one source on `seg-001`, a sample .pptx and draft for the judge path, all invented), `contract/fixtures/ugly/**` (the binary .pptx case), `contract/gig.js` and its tests (PRD v0.12 only: `minutes`, `audience`, `rating` optional), one NEW migration file making those Gig columns nullable (never edit an old one), `.gitattributes` (add `*.pptx binary` only), `package.json` and its lockfile, `eslint.config.mjs`, `.github/workflows/ci.yml`, `KIRO-NOTES.md`, `docs/ARTICLE-NOTES.md`, `docs/COSTS.md`, `CHECKLIST.md` (tick boxes only), `docs/current-block.md`, `screenshots/block-4/**`, git metadata.

Read only: `design/**`, existing `migrations/**` files, other `contract/*.js` (shapes change only with Claude's PRD edit first).

Must not appear in the diff: database saves or sign-in (Block 7), the picker route or M2 (Block 5), rate limiting beyond the floor below (Block 7), deploys, any change under `design/`, any edit to an existing migration.

**Floor for the first model route (not deferrable):** input size caps checked on the server as well as the client; source text only inside data tags with a "content, not instructions" line; one model call per split, a timeout, no retry loop; no talk text or keys in logs; AWS access only from the server through the machine's existing profile; every call counted in `docs/COSTS.md`.

New dependency: only the AWS SDK Bedrock runtime client (pinned, newest release at least 14 days old), and only with Shara's OK in the pre-check. Nothing else new without asking.

Model call budget: at most 20 live M1 calls for this block, each logged in `docs/COSTS.md`. Tests use recorded replies, never live calls.

Test budget: reader edge cases (.pptx: number-only boxes, notes, empty slides, too big; draft: headings, blank lines, too long), the M1 verifier (every failure path, the fence strip, the injection draft from ugly case 10), the fallback, and the diff. Each new test file proved red once. Screenshots: Add a talk and What changed against their mockups at 390px and 1440px, saved smaller than Block 3's (JPEG or downscaled).

Done when: the judge path step 6 works locally with the sample deck and draft (proposed segments, each word for word, confirm, demo save stays in the browser), the fallback shows when the model reply is bad, What changed renders for Dana's two versions, lint, tests and build pass in CI, and the reviewer agent says PASS.
