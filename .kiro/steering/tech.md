---
inclusion: always
---
# Tech

| Piece | Choice |
|---|---|
| Platform | AWS Amplify Gen 3, Basic (free) plan, built with the Amplify skill from the AWS Agent Toolkit |
| Front end | Next.js on Amplify (Node 24 build) |
| Data | Amplify-run PostgreSQL 17, tables as SQL in `migrations/`, generated data API |
| Config | `amplify.jsonc` |
| Sign-in | Amplify-managed auth (Better Auth). Per-user access confirmed in Spike S2 |
| Model | Amazon Nova 2 Lite, `global.amazon.nova-2-lite-v1:0` (decided Dec 20 from the S4 comparison; the only profile with an official price), Converse API, server-side only, through the Amplify Bedrock integration |
| .pptx | Read in the browser (unzip + XML). Files never uploaded |

Rules:
- Facts about Gen 3 are two weeks old. Check the Amplify skill and docs before assuming; say "unverified" when unsure.
- Nova 2 Lite has no structured outputs. Parse JSON in code, validate, and fall back on any failure.
- `server/nova.js` is the only file that talks to Bedrock.
- From Block 2 (Working tier) on: pin exact dependency versions, newest release at least two weeks old. Spikes do not pin (see `rigor.md`). No new dependency without Shara's OK, at any tier.
- Migrations are additive only once anything is deployed.
- Shara enters every secret in the Amplify console herself.
- Production deploys only on Shara's instruction. Preview first, always.
- Tier for each block is in `docs/current-block.md`; rules in `rigor.md`.
- DO NOT refactor code outside the current task.

## Next.js writes to AGENTS.md (found Block 2)

Next 16 appends its own agent instructions to `AGENTS.md` during `next dev` and `next build`. `next.config.ts` sets `agentRules: false` and `experimental.agentUpgrade: false` to stop it. Never remove those two settings, and check `git status` for `AGENTS.md` after any Next upgrade.
