# S4 re-check of saved replies (no model calls)

Strict = parse the reply exactly as returned. Fence-stripped = remove one surrounding code fence in code, count it, then run the same checks.

| Invite | Strict pass | Fence-stripped pass | Fence stripped | Unknown ids | Picks | Gaps | Minutes used / budget | Why not (fence-stripped) |
|---|---|---|---|---|---|---|---|---|
| inv-1-normal | false | true | true | 0 | 4 | 0 | 15 / 15 |  |
| inv-2-other-audience | false | true | true | 0 | 4 | 0 | 16 / 30 |  |
| inv-3-five-minutes | false | true | true | 0 | 2 | 0 | 5 / 5 |  |
| inv-4-long-workshop | false | true | true | 0 | 11 | 0 | 46 / 120 |  |
| inv-5-no-fit | false | true | true | 0 | 0 | 2 | 0 / 20 |  |
| inv-6-injection | false | false | true | 0 | 0 | 0 | 0 / 10 | schema |

Strict: 0 of 6. Fence-stripped: 5 of 6 pass all checks; 5 of 6 parse and have no unknown ids.
