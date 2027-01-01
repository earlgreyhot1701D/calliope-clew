# Calliope Clew

Build tracker for Avanti Clew. Agents tick a box the moment its work is verified (not when it is started). Source of truth for scope is `docs/prd.md`; this file only tracks progress.

## Phase 0: Plan and setup
- [x] Pick the idea and check originality
- [x] Name it: Calliope Clew
- [x] Choose the UI (index-card corkboard mockup)
- [x] PRD with gates, MUST / STUB / NEVER, done line
- [x] Repo setup files (AGENTS.md, steering, reviewer, license)
- [x] Official rules read in full
- [x] Dr. Kahlo plan review, all fixes applied

## Phase 1: Spikes
- [x] S6: Nova test call and $10 budget with 4 alerts
- [x] S2: Gen 3 app deploys with email sign-in and per-user data
- [x] S3: Amplify skill installed and used in Kiro
- [x] S4: Nova returns pick JSON that passes the verifier
- [x] S5: free plan pause verified, keep-alive planned
- [x] Spike preview deleted, Block 1 closed

## Phase 2: Data foundation
- [x] Docker running and Gen 3 local commands work
- [x] App scaffold at the repo root
- [x] Data shapes and SQL migrations, owner-only access
- [x] Normal fixture: sample speaker Dana Okafor
- [x] Ugly fixture: every edge case in PRD G4
- [x] Two Kiro hooks
- [x] CI: lint plus the Job-line test
- [x] Block 2 PR merged

## Phase 3: Corkboard screens
- [x] Shara approves the mock-to-build map for the three mockup screens
- [x] Build a talk screen matches the mockup
- [x] The Memory screen matches the mockup
- [x] Segment detail screen matches the mockup
- [x] Side-by-side screenshots pass, desktop and mobile
- [ ] Block 3 PR merged

## Phase 4: Add a talk
- [ ] Shara approves the Add a talk and What changed screens
- [ ] .pptx reader in the browser
- [ ] Draft reader (paste or .md)
- [ ] Model proposes segments, code checks every one word for word
- [ ] Confirm before save, versions, what changed
- [ ] Backfill past gigs on upload
- [ ] Block 4 PR merged

## Phase 5: Build a talk
- [ ] First live global. Nova call from the deployed app
- [ ] Picks verified, time fit, honest gaps
- [ ] Day-one picks with zero gigs ("New" labels)
- [ ] Fallback when the model fails
- [ ] Copy as script: outline to clipboard and .md for the next deck
- [ ] Golden set of 6 invites passes
- [ ] Block 5 PR merged

## Phase 6: Memory
- [ ] Shara approves the Log a gig screen
- [ ] Gigs, ratings per segment, sources
- [ ] "How did it go?" prefilled gig log from an outline
- [ ] Return nudge for a passed gig date
- [ ] Block 6 PR merged

## Phase 7: Demo mode, sign-in, export
- [ ] Demo mode with no login
- [ ] Sign-in, each speaker sees only their own data
- [ ] Export my data
- [ ] Rate limits and daily AI cap
- [ ] 11-point pre-deploy checklist
- [ ] Block 7 PR merged

## Phase 8: Ship
- [ ] Production deploy on Amplify, live public URL
- [ ] Keep-alive running (until winners are announced)
- [ ] README: judge path, how it was built, cost, limits, license
- [ ] Cold-browser reality check on the live URL
- [ ] Ship by Mon Jan 11, 9 PM PT

## Phase 9: Submit (by Jan 15, 11:59 PM PT)
- [ ] Demo video under 3 min, says the competition name, description starts #AWSAmplifyCompetition, no trademarks
- [ ] Builder Center article, 500+ words, items a to g with real cost
- [ ] Submission tagged #workplace-efficiency
- [ ] Submitted
