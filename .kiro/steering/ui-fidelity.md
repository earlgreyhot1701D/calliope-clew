---
inclusion: fileMatch
fileMatchPattern: ["app/**", "components/**", "**/*.css"]
---
# UI fidelity: the mockup is the source of truth

`design/studio-mockup/` is binding. Screens: `Screens/Desktop_*.png` (1440px), `Screens/Mobile_*.png` (390px). Reference build: `CalliopeClewStudio.html`.

- **Duplicate the mockup like for like.** Layout, cork texture, cream ruled cards, red top rule, rotations, pins, tape, clothespins on string, tally marks, the dashed gap card, the pencil sum, the stamp button, fonts (Caveat, Kalam, Courier Prime from `design/studio-mockup/Type/`), colors. Not inspiration. Not "in the spirit of."
- **The look is binding; the sample content is placeholder.** Content comes from fixtures or data.
- Follow the approved mock-to-build map in the block's spec: each element is keep / real data / "Not built yet" panel / drop.
- **PASS needs a side-by-side screenshot** of every built screen next to its mock screen at 390px and 1440px.
- Improvement ideas: list them separately, numbered. Build none until Shara approves.
- Known fixes: no stray period under item numbers on mobile; tally marks everywhere (never "5/5" text); lists rendered with textContent.
- A screen not in the mockup ("Add a talk") gets a mockup addition approved first. Same materials.
- Never: grids of identical rounded cards, gradients as decoration, emoji as icons, default system blue, sidebar nav.
