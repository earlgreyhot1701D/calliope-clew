---
inclusion: always
---
# Rigor

The tier for the current block is in `docs/current-block.md`. Tiers are prohibitions, not effort levels.

| Tier | Must not appear in the diff | Block ends when |
|---|---|---|
| Spike | Test files, dependency pinning, sync or drift scripts, README, anything outside the spike folder | The yes/no question is answered. Either answer ends it. |
| Working | Tests beyond the happy path plus listed edge cases, performance work, abstraction for a second use that does not exist | The MUST line works and the reality check passes |
| Full | Nothing is off-limits | The 11-point checklist is complete |

**The floor, every tier, from the first run:** try/catch on every fetch; outbound rate limits; nothing secret or personal in logs; a cost cap and loop bounds on model calls; untrusted text treated as data.

**Tests:** only tests that guard a user promise, a failure already caught once, or a floor item. Each block's test budget is in its row in `docs/prd.md` G11. While iterating, run only the tests for touched files. Full suite once before a commit. Live model calls only with Shara's OK, counted.

**Every new guard fails once on purpose** (break it, see red, restore). **Bugs:** reproduce first, then write the failing test, fix, rerun.

**End of block:** PASS or FAIL; is anything from a spike still here; does this move toward the done line. Reality check on the deployed preview, not the source tree.
