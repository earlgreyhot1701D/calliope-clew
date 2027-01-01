# Current block

**Block 3: static corkboard screens from the mockup, against fixtures.** Tier: **Working**. Prompt: `prompts/03-block3-screens.md`.

Scope (PRD G8 and G11 row 3): the app shell and the three mockup screens, built like for like from `design/studio-mockup/` and filled from `demo/dana-okafor.json` and `demo/sample-invite.json`:
- **Shell (every screen):** cork board, wordmark, nav tape (Build a talk, The Memory, Segments, Add a talk), demo-mode tape ribbon, footer tape (Export my data, Sign in, About linking clewlabs.org). Fonts from `design/studio-mockup/Type/` copied into `public/fonts/`.
- **Build a talk:** the invite sticky note (read-only in this block), the saved outline's cards with tally marks and "why this one", the dashed gap card, the pencil sum, the "Save this outline" and "Copy as script" stamps.
- **The Memory:** gigs on the string, newest first by stored date.
- **One segment up close:** exact text, talks that used it, rating at each gig as tally marks, sources.
- **"Not built yet" panel** in the same materials, for every control whose behavior belongs to a later block (Build it, Save, Copy as script, Add a talk, Log a gig, Export, Sign in). No half-built behavior.

File allowlist: `.kiro/specs/3-screens/**`, `app/**`, `components/**`, `lib/ui/**` (pure helpers such as tally and date formatting), `public/**`, `tests/**`, `scripts/**`, `package.json` and its lockfile, `eslint.config.mjs`, `.github/workflows/ci.yml`, `.gitattributes`, `README.md` (Status line links only), `KIRO-NOTES.md`, `docs/ARTICLE-NOTES.md`, `CHECKLIST.md` (tick boxes only), `docs/current-block.md`, `screenshots/block-3/**`, git metadata.

Read only: `design/**` (the source of truth; never edit), `contract/**`, `demo/**`, `migrations/**`.

Must not appear in the diff: model calls or API routes, the .pptx or draft readers, saving anything, sign-in, export logic, deploys, any change under `design/`, `contract/`, `demo/` or `migrations/`.

New dependency: a screenshot tool (Playwright, pinned) only with Shara's OK in the pre-check. Nothing else new without asking.

Test budget: one render test that loads the Dana fixture through the contract validators and renders each screen without throwing (and renders the ugly zero-talks case as a written empty state, never blank), plus the side-by-side screenshots. Each new test file proved red once.

Done when: all three screens match their mock at 390px and 1440px in side-by-side screenshots committed under `screenshots/block-3/`, the carry-over fixes hold (no stray period under item numbers on mobile, tally marks not "5/5", no innerHTML), lint, tests and `npm run build` pass in CI, and the reviewer agent says PASS.
