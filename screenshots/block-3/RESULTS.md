# Block 3 results (Dec 31 2026, Pacific)

Side-by-side screenshots: the mock (`design/studio-mockup/CalliopeClewStudio.html`, left) and the build (right), both shot by Microsoft Edge 159.0.4402.78 headless with `node scripts/screenshots.mjs` at the same width and full page height. The committed `design/studio-mockup/Screens/*.png` stay the reference (1440x900 viewport crops). The capture method matches the reference: the mock's 390px Memory shot is 2060 px tall, the same height as the committed `Mobile_memory.png`.

## The seven pairs (image, size, mock size, build size)
- build-390.png  820x2083  mock 390x1914  build 390x2025
- build-1440.png  2920x1026  mock 1440x935  build 1440x968
- memory-390.png  820x2447  mock 390x2060  build 390x2389
- memory-1440.png  2920x1249  mock 1440x900  build 1440x1191
- segment-390.png  820x997  mock 390x900  build 390x939
- segment-1440.png  2920x958  mock 1440x900  build 1440x900
- segment-back-390.png  820x961  mock 390x900  build 390x903

## Known differences (data and approved additions, not styling)
- **Gigs:** Dana has 7 gigs, the mock 6 (the extra one is Riverside Garden Club, Jul 18). That is why the 390px Memory build is 2389 px against the mock's 2060 (one more stub, plus the "Log a gig" tape), and the 1440px Memory has a third row of stubs. It reads "7 gigs · newest first". Stub numbers run No. 01487 to No. 01481 (the mock's run 01486 to 01481).
- **Tally marks instead of "5/5":** the stub reaction line and the segment stats line show tally marks (with a hidden "n of 5" label) and "5.0 average" instead of "4.5/5 average". The build has no "/5" text anywhere (a test checks it).
- **Added controls (mock-to-build map):** "Add a talk" in the nav, "Sign in" in the footer, "Log a gig" tape on the Memory, "Build it" stamp on the invite note, "Copy as script" stamp and "or download .md" link beside Save, "Add a source" on the back card. Each opens the "Not built yet" panel.
- **Real data:** the segment picker lists real titles grouped by talk (the mock says "Segment 1"); the pager reads "1 of 11"; `seg-001` has no stored source, so its back card says "No sources yet."; the stored text has two paragraphs.
- **Hidden `h1`:** Build and Memory have a visually hidden `h1`; the visible tape is an `h2` with the same look.
- **Carry-over fix:** the mock shows a stray period under item numbers 2, 3 and 4 at 390px; the build does not.
- **Focus ring on stamps:** the mock's stamp outline hides the focus ring, so keyboard focus on a stamp now shows the 3px ring with a 2px offset. Nothing changes when a stamp is not focused.
- **Same as the mock, on purpose:** at 390px the demo ribbon is drawn with CSS generated text and hides the speaker's name (`#demo{font-size:0}` plus `#demo:before`), so a screen reader may hear the ribbon once and the name not at all on phones.

## Cork
`Cork.png` is not byte-identical to the mock's canvas tile (10x10 block means differ by 1.13 of 255, at most 3.3). At 390px and 1440px the cork in the build and the mock look the same, so the PNG is used and no canvas code was ported.

## Contrast (colours from the mock's CSS; the second figure darkens the paper 13% for the grain overlay)
- Stub reaction line, 21px bold Caveat (large text, 3:1): 6.72:1 nominal, 4.99:1 with the grain darkened 13% (need 3) PASS
- Stats line, sum, gap card, 21 to 28px bold Caveat (large, 3:1): 6.31:1 nominal, 4.70:1 with the grain darkened 13% (need 3) PASS
- Stub small line "No. 01487", 14px Courier Prime (4.5:1): 14.43:1 nominal, 10.71:1 with the grain darkened 13% (need 4.5) PASS
- Body text on paper, 17px Courier Prime (4.5:1): 14.96:1 nominal, 11.15:1 with the grain darkened 13% (need 4.5) PASS
- Pencil sum red on tape, 28px bold Caveat (3:1): 5.12:1 nominal, 3.83:1 with the grain darkened 13% (need 3) PASS
- Nav tape ink, 19px bold Caveat on tape (4.5:1, not large): 12.14:1 nominal, 9.07:1 with the grain darkened 13% (need 4.5) PASS
- Reset, Add a segment links: ink on paper, 16 to 20px (4.5:1): 14.96:1 nominal, 11.15:1 with the grain darkened 13% (need 4.5) PASS

No misses. Nothing was restyled.

## Keyboard and accessibility checks
See the "Step 8" entry in `KIRO-NOTES.md` (headings, landmarks, tap targets, tab order with 3px/2px focus rings, dialog open, Escape and focus return, hamburger, tabs, search, reduced motion, 404 page). Unverified: a synthesized Enter keypress did not activate a button in headless Edge, so the dialog was opened with a click.

## Commands run on the final tree (raw results)
```
npm ci                                  exit 0
npm ls --depth=0                        exit 0 (two optional packages listed "extraneous": @emnapi/runtime@1.11.3, @img/sharp-wasm32@0.35.6; none missing or invalid)
npm run lint                            exit 0
npm test                                exit 0   tests 30, pass 30, fail 0, skipped 0
npm run build                           exit 0   routes: /, /memory, /segments, /segments/[id] (14 ids), /_not-found
node scripts/check-job-lines.mjs        exit 0, no output
git status --short AGENTS.md            (no output: AGENTS.md unchanged)
git diff --name-only origin/main...HEAD -- contract demo migrations    (no output: untouched)
git log --format='%h %s' origin/main..HEAD -- design    3e9f0ef Claude: live segment rule, stub tally row
```