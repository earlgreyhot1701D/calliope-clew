# Mock-to-build map

Dec 20 2026. Status: APPROVED by Shara for Block 3's three screens (Dec 31). Add a talk and What changed approved by Shara for Block 4 (Jan 1, on a card). The editable invite and fallback (invite.html) approved by Shara for Block 5 (Jan 1, on a card). Log a gig (gig.html) approved by Shara for Block 6 (Jan 1, on a card). Start here (start.html) approved by Shara for Block 8 (Jan 1, on a card), with the four first-run fixes in PRD v0.17. Once approved, each UI spec copies its screen's rows.

**The look is binding. The sample content is placeholder.** Calls: **keep** (build exactly as shown), **data** (same look, real data or fixture), **not yet** ("Not built yet" panel in the same materials), **drop** (do not build).

Locked mockup: `design/studio-mockup/`. Additions for screens the mockup did not have: `design/mockup-additions/` (Claude, Dec 20, same CSS and materials, needs approval).

## Every screen
| Element | Call | Notes |
|---|---|---|
| Cork board, frame shadow | keep | |
| "Calliope Clew" wordmark with red pencil underline | keep | |
| Tagline tape | keep | Hidden under 1180px, as in the mock |
| Nav tape: Build a talk, The Memory, Segments | keep + add | Add "Add a talk" (see additions). Current page gets the pencil underline |
| "Demo mode, sample speaker / Dana Okafor" tape | data | Shows only in demo mode. Signed in: the speaker's name and a "Sign out" link |
| Hamburger on mobile | keep | |
| Footer tape: Export my data | data | Real export of the `ExportFile` shape |
| Footer tape: About | keep | Links to clewlabs.org |
| (missing) Sign in | add | Small "Sign in" link on the footer tape, same style. Sign-in page itself reuses the sticky note + stamp button |

## Build a talk (Desktop_build, Mobile_build)
| Element | Call | Notes |
|---|---|---|
| Yellow sticky note with invite | data | Becomes editable (addition: `invite.html`): event, minutes, audience, time of day, anything else, "Build it" stamp |
| "23 of 25 min" card with hatched bar and "2 min remaining" | data | Code computes from picks and invite minutes |
| Dashed gap card "Nothing on giving feedback yet." | data | Text from M2 gaps, up to 3 gap cards. Hidden when there are no gaps |
| Gap card "Add a segment" link | keep | Speaker writes their own segment (their words, not the model's). Saves only after confirm |
| "Your outline" tape | keep | |
| Outline cards: number, title, tally, minutes, "Why this one" | data | From M2 picks; tallies from the segment's average rating; "New" when unrated |
| Tape and pin variations per card | keep | |
| Pencil sum "4 + 6 + 5 + 3 + 5 = 23 min" | data | Code sums |
| "Save this outline" stamp + confirm dialog | keep | Dialog text: real counts. Demo: "in this browser" |
| (missing) Copy as script | add (PRD MUST 17) | A second, smaller stamp beside "Save this outline": **"Copy as script"**, with a pencil link under it, "or download .md". Shows only after an outline is built; works in demo mode and without saving. On click, a tag-tape note: "Copied. Paste it into your notes or slide tool. Gaps say To write." Announced to screen readers (live region). If the clipboard is blocked, the note says so and the .md download is the fallback, never a silent fail |
| Tally hover shows "5/5" | drop | Use a visually hidden "5 of 5" label instead (a11y.md) |
| (missing) Fallback state | add | Tape banner "Picked by rating..." (addition: `invite.html`) |
| (missing) Loading state | add | Cards fade in one by one; "Pinning your cards..." on the tag tape; reduced-motion: no animation |
| (missing) Error state | add | Tag tape in red pencil with a plain message and "Try again" |

## The Memory (Desktop_memory, Mobile_memory)
| Element | Call | Notes |
|---|---|---|
| Search sticky note | data | Searches venue, audience, note |
| Date and Audience filters, Reset | data | Options built from the speaker's gigs |
| "6 talks · Newest first" tape | data | Wording: "<n> gigs · newest first", n from the data (Dana has 7) |
| Rope with clothespins, ticket stubs | keep | |
| Stub: venue, date, minutes, audience | data | |
| Stub: "5/5 · Laughed at the printer story." | data | **Fix:** tally marks instead of "5/5" text, on the stub's reaction line beside the note, with a hidden "5 of 5" label |
| Stub number "No. 01486" | data | Sequential per speaker |
| (missing) "Log a gig" | add | Addition: `gig.html`. Reached from a "Log a gig" tape on this screen, and (v0.11) from a "How did it go?" stamp on a saved outline, which opens it prefilled: event, audience, minutes, and the picked segments with optional one-tap stars |
| (missing) Return nudge | add (MUST 20) | A tag-tape note at the top of the board on open: "You gave <event> on <date>. How did it land?" with a "Log it" link and an "x". Shows once per outline |
| (missing) Backfill on upload | add (MUST 21) | On the Add a talk confirm screen, a pencil link "Given this before? Log those gigs" opening small venue + date rows, ratings optional |
| (missing) Empty state | add | One blank stub on the string: "No gigs yet. Log your first one." |

## One segment (Desktop_segment, Mobile_segment, Mobile_back)
| Element | Call | Notes |
|---|---|---|
| "Back to outline" and segment picker | data | Picker lists the speaker's live (not retired) segments by title, grouped by talk, not "Segment 1". Retired segments stay reachable by URL |
| Front card: title, full text, "4 min · 4 talks · 4.5/5 average" | data | Average shown as tally plus "4.5 average" (no "/5"), and the number in words for screen readers |
| Flip arrow (desktop), Front/Back tabs (mobile) | keep | |
| Back card: "Used in these talks" with tallies | data | |
| Sources | data | Plus an "Add a source" link (same style), confirm before save |
| Pager "1 of 5" | data | "<i> of <n>" over the same live segments as the picker |
| (missing) "What changed" between versions | add | Addition: `diff.html`. Reached from the segment and the talk |

## Add a talk (new screen, addition `add.html`)
| Element | Call | Notes |
|---|---|---|
| Sticky note: talk title, version line | data | Same title as an existing talk makes a new version |
| "Drop your deck" dashed card | keep | Shows slides read; says the file stays on the device. Copy says "Any slide file saved as .pptx": no product names (official rules ban third-party trademarks in the video) |
| "Paste your draft" card | keep | Shows paragraphs read |
| Proposed segment cards with green "Word for word from..." check | data | Source label from paragraph origins. Rename, Merge with next, Split here, Read full text |
| Pencil sum + "Save this talk" stamp + demo note | keep | Confirm dialog before save |

## Known carry-over fixes
1. Mobile: stray period wraps under item numbers 2, 3, 4 (also visible in `add.html`)
2. Tally marks everywhere; never "5/5" text
3. textContent only; the mockup's innerHTML is not carried over
