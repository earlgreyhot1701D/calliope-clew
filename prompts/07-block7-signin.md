# Prompt 07: Block 7 Sign-in, export and the safety limits (paste into Kiro)

Written by Claude, Jan 1 2027. Paste everything below the line into a **fresh** Kiro chat.

---

Block 7 for **Calliope Clew**. Read `AGENTS.md`, `docs/current-block.md` (quote its first bold line in your first reply), `docs/prd.md` v0.16 (G2 MUST 11 to 14; G4; G7; G9 the 11-point table; G11 row 7), `.kiro/steering/security.md`, the map row "Sign in", the spike S2 notes and the Blocks 4 to 6 notes in `KIRO-NOTES.md`.

**Tier: Full. The 11-point checklist applies. No production deploy (that is Block 8). No secret ever in code, config or chat.**

My standing rule: don't add steps for me. If you can run it, you run it. I only click a browser or Windows prompt. Run `aws amplifygen3 local run` in the background (it holds the shell). Push and open the PR as two separate commands.

## Step 1: read-only pre-check (one reply, then wait)
1. How sign-in works on Gen 3 today (re-check the current docs and the S2 spike code), and the sign-in page in the corkboard style.
2. How signed-in reads and writes reach Postgres with row-level security, and how demo mode stays browser-only.
3. How `/api/pick` builds candidates on the server for a signed-in speaker.
4. Export and its round-trip test.
5. Rate limits and the daily cap in `UsageCounter`: numbers you propose, how they trip, what the screen says.
6. How you will fill `docs/PREDEPLOY.md` with evidence for all 11 points.
7. Any new package (name, version at least 14 days old) for my OK. The better-auth advisory: what `npm audit` says now.
8. The polish items (gig Edit and Delete, the demo-store split, the a11y pass).
9. Anything that conflicts, then your own numbered suggestions.

## Step 2: after I approve
Write `.kiro/specs/7-signin/requirements.md`, then `design.md`, stopping for my approval after each. Then write `tasks.md` and build all the way through, one commit per step. Draft PR once CI is needed. Stop only at a blocker or when the PR is ready with `docs/PREDEPLOY.md` filled and screenshots.

## Rules for this block
- Branch `block-7-signin`. Delete it after merge.
- Live model calls: at most 10, each logged in `docs/COSTS.md`.
- Ownership is enforced in the database (row-level security), never only in the browser.
- All user text is untrusted. React text only; no `dangerouslySetInnerHTML`, no `innerHTML`.
- Do not edit `docs/prd.md`, `docs/DECISIONS.md`, anything under `design/`, or an existing migration. Put decisions in your recap; Claude records them.
- Files you may touch: the allowlist in `docs/current-block.md`. DO NOT refactor other code beyond the named demo-store split.
- You never see, type or commit a secret. Test speakers use throwaway passwords that stay out of the repo and the chat.
- Add dated bullets to `docs/ARTICLE-NOTES.md` when something surprises you, breaks, costs money or changes the plan. Tick `CHECKLIST.md` boxes only when verified.

End every reply with a detailed recap for Claude (what ran, what came back, versions and hashes, what is unverified, what waits on me), then "Suggestions and feedback".
