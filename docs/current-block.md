# Current block

**Block 7: Sign-in, export and the safety limits.** Tier: **Full** (the 11-point pre-deploy checklist applies). Prompt: `prompts/07-block7-signin.md`.

Scope (PRD G2 MUST 11, 12, 13, 14; G7; G9 the 11-point table; G11 row 7), using the map row "Sign in" (a small footer link; the sign-in page reuses the sticky note and stamp):
- **Sign-in:** Amplify-managed auth (Better Auth on Gen 3, as proven in spike S2). Signed out = demo mode, unchanged. Signed in = the speaker's own data from Postgres, with row-level security doing the enforcement (never a client filter alone). The sign-in page matches the corkboard materials.
- **Signed-in saves:** Add a talk, Save this outline, Log a gig and Add a source write to the database after the same confirm step. Demo saves stay in the browser and never reach the database.
- **Server reads its own data when signed in:** `/api/pick` builds candidates on the server from the signed-in speaker's rows (closes "the server trusts the client's candidates"). Demo mode keeps the Block 5 path.
- **Export my data (MUST 13):** one `ExportFile` JSON from every screen, for demo (browser data plus sample) and signed in (database rows). A round-trip test: export, validate with the contract, import into a fresh demo store, same counts.
- **Rate limits and the daily AI cap:** per IP and per session on `/api/split` and `/api/pick`; a daily cap on all model calls kept in the Postgres `UsageCounter` table that trips with no decision needed. It replaces the in-process 20-call counter. The route logs reason codes separately from results (no text).
- **The 11-point pre-deploy checklist (PRD G9):** each point marked Verified, Failed or N/A with evidence, in `docs/PREDEPLOY.md`. Auth test output is written to a file (the shell drops output when a password variable is set).
- **Polish carried in:** gig Edit and Delete on a stub (confirm before delete); split `lib/demo-store.js` into files under about 200 lines with one job each; a11y pass on Build, Add and Segments (Tab order, focus rings, native controls) and a measured contrast for the dimmed rows; check the better-auth advisory from `npm audit` and report.

File allowlist: `.kiro/specs/7-signin/**`, `app/**`, `components/**`, `lib/**`, `server/**`, `public/**`, `tests/**`, `scripts/**`, `amplify/**` and the Gen 3 backend config the auth needs, NEW migration files only, `contract/*.js` only if PRD G4 already names the change, `package.json` and its lockfile (only the packages named in the pre-check and approved), `docs/PREDEPLOY.md`, `KIRO-NOTES.md`, `docs/ARTICLE-NOTES.md`, `docs/COSTS.md`, `CHECKLIST.md` (tick boxes only), `docs/current-block.md`, `screenshots/block-7/**`, git metadata.

Read only: `design/**`, existing migrations.

Must not appear in the diff: a production deploy (Block 8), any secret or key in code or config, a client-side-only ownership check, edits to existing migrations, changes under `design/`.

Model call budget: at most 10 live calls (cap and limit tests use recorded replies or a stub).

Test budget: the auth boundary (speaker A cannot read or write speaker B's rows, scripted as in S2), the daily cap tripping, the rate limit, the export round trip, signed-in pick candidates come from the server, gig edit and delete. Each new test file shown red once. Screenshots: the sign-in page and one signed-in screen at 390px and 1440px, JPEG.

Done when: two test speakers each see only their own talks, gigs and outlines; demo mode is unchanged; export round-trips; the cap and rate limit trip on a local run; `docs/PREDEPLOY.md` has all 11 points with evidence; lint, tests and build pass in CI; the reviewer agent says PASS.
