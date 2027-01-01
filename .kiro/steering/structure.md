---
inclusion: always
---
# Structure

Proposed map. Spec 2's design.md confirms it against what the Amplify skill generates.

```
app/                 Next.js routes and screens (build, memory, segment, add)
app/api/pick/        validate invite, filter candidates, call Nova (M2), verify, fit
app/api/split/       validate source, call Nova (M1), verify paragraph ids
components/          corkboard pieces: Card, GapCard, Tally, PencilSum, Tape, Pin, Ticket
ingest/              pptx.js, draft.js (browser only, pure)
lib/                 pure functions: minutes, fit, diff, filter, export
server/              nova.js, guard.js (rate limit, daily cap; counts in Postgres), verify.js
contract/            shapes and fixtures (normal + ugly)
demo/                sample speaker fixture for demo mode
migrations/          SQL, additive only after first deploy
design/              the locked mockup (read-only)
docs/                prd.md, current-block.md, RISKS.md, DECISIONS.md
```

- **One file, one job.** First line of every code file: `// Job: <one sentence>` (`-- Job:` in SQL, `# Job:` in YAML and shell; JSON/JSONC, generated `next-env.d.ts` and `design/` are exempt). If you need a second sentence, split the file.
- Pure logic in `lib/` and `ingest/` has no DOM and no network.
- UI never calls Bedrock. Only `app/api/*` routes call `server/`.
- Around 200 lines is a tripwire for review, not a rule.
