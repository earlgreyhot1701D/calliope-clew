# Calliope Clew: three UI mockup prompts

Dec 20, 2026. One prompt per direction. Paste each into your mockup tool on its own (Gemini, Stitch, v0, Lovable, any of them). They all share the same screens and demo content, so you can compare the three looks fairly.

---

## Shared brief (already included in each prompt below)

Calliope Clew remembers every talk a speaker gives: each version, the story segments, where it was given, how the room took it, and the sources cited. When a new invite comes in, it builds an outline using only segments the speaker already owns and rated, gives a "why this one" line for each, and shows a gap where nothing fits. It never makes up new material.

Screens to mock:
1. **Build a talk**, the hero screen. Invite at the top: "Riverside Library Staff Day. 25 min. New supervisors. 9 AM." Below it, the outline: 5 picked segments in order, each with its title, a star rating from past gigs, and one "why this one" line. One gap: "Nothing on giving feedback yet." Primary button: "Save this outline." A confirm step appears before saving.
2. **The memory.** A history of 6 past gigs, each with venue, date, length, audience and how it landed (a 1 to 5 rating plus one short note like "laughed at the printer story").
3. **One segment up close**: the segment text word for word, which talks used it, its rating at each, and the sources it cites.

On every screen: a thin "Demo mode, sample speaker" ribbon, an "Export my data" link, and a small "About" link (it goes to clewlabs.org).

Demo speaker: Dana Okafor, a workplace trainer. Segment titles: "The printer that ate my slides," "Three questions before any new tool," "What a bounded pilot looks like," "The $150K chatbot nobody tested," "Monday morning homework." Real-feeling text only, no lorem ipsum.

Layout: mobile first (390px wide), plus a desktop version at 1440px. Body text 16px minimum, contrast at least 4.5:1, tap targets 44px.

---

## Prompt 1: Index cards on a corkboard

```
Design a web app UI mockup for "Calliope Clew", tagline "Remembers every talk you give, so the next one lands." Show 3 screens, mobile (390px) and desktop (1440px).

THE CONCEPT: a speaker's backstage corkboard. Every story segment is a real 3x5 index card. Building a new talk means pinning cards in order. This is the whole visual idea, so commit to it completely.

LOOK AND MATERIALS
- Background: warm cork texture, fine grain, low contrast so the cards pop. Not cartoonish.
- Cards: cream ruled index cards (#FBF7EC) with a thin red top rule and faint blue lines, very slightly rotated (between -1.5 and 1.5 degrees, never all the same), a soft two-layer paper shadow, one corner a little curled.
- Fasteners: one brass push pin or one strip of washi tape per card, varied. Never both.
- Type: card titles in a confident handwriting-style display font (like "Caveat Brush" or "Kalam", bold), card body in a clean typewriter-adjacent serif (like "Courier Prime" or "IBM Plex Mono"), and app chrome in one quiet humanist sans. Three families at most.
- Color: cork, cream, ink navy (#1F2A44) for text. ONE accent: a red pencil (#C8442F) used only for ratings marks, the gap card and the primary button.

THE ONE BOLD MOVE: the gap card. Where the outline has nothing to say, show an EMPTY index card with a dashed outline, pinned in its slot, with "Nothing on giving feedback yet" handwritten in red pencil. It should be the most memorable thing on the screen.

SCREEN 1, BUILD A TALK (hero): the invite reads like a sticky note pinned at the top left ("Riverside Library Staff Day. 25 min. New supervisors. 9 AM."). Five cards pinned in a loose column, numbered in red pencil in the margin. Each card: segment title, a 1 to 5 rating drawn as hand-pencilled tally marks (not emoji stars), and a "why this one" line in smaller type. The running time is added up in pencil at the bottom like a hand-done sum: "4 + 6 + 5 + 3 + 5 = 23 min". Primary button looks like a rubber stamp: "Save this outline".

SCREEN 2, THE MEMORY: past gigs as a stack of event-ticket-sized cards clipped along a string with tiny clothespins, newest first. Each shows venue, date, length, audience and a handwritten one-line note on how it landed.

SCREEN 3, ONE SEGMENT: a single index card held large, front side with the full text, and a "flip" corner showing the back: which talks used it, its rating at each, and its sources written like footnotes.

DEMO CONTENT: speaker "Dana Okafor", workplace trainer. Segments: "The printer that ate my slides", "Three questions before any new tool", "What a bounded pilot looks like", "The $150K chatbot nobody tested", "Monday morning homework". Real sentences, no lorem ipsum.

ALWAYS VISIBLE: a thin masking-tape ribbon across the top that says "Demo mode, sample speaker"; small "Export my data" and "About" links handwritten at the bottom of the board.

AVOID: flat white cards in a grid, rounded SaaS panels, gradients, emoji, a sidebar nav, perfectly aligned everything. It should feel like a real board someone uses, but never messy enough to hurt readability. Body text 16px minimum, contrast 4.5:1.
```

---

## Prompt 2: Tour poster

```
Design a web app UI mockup for "Calliope Clew", tagline "Remembers every talk you give, so the next one lands." Show 3 screens, mobile (390px) and desktop (1440px).

THE CONCEPT: a speaker's career as a band's tour poster. Every past talk is a tour date. A new invite is the next show, and the outline is the set list. Commit to the printed-poster feeling.

LOOK AND MATERIALS
- Print feel: two-color letterpress or screen print on off-white poster stock (#F3EEE3) with subtle paper grain and slight ink misregistration (1 to 2px offset on the second color). Ink edges a little uneven.
- Two inks only: deep ink black-blue (#1B1F3B) and one loud poster color, tomato orange (#E4572E). No third color. Use halftone dots of the orange for tints.
- Type: tall condensed woodtype display for headlines (like "Bebas Neue", "Alfa Slab One" or "Rye" style slab, pick ONE), stacked and tightly packed like a real gig poster, with sizes jumping hard (the venue name 3x the date). Body in a sturdy grotesque sans. Two families total.
- Ornaments: simple printer's rules, stars and arrows only, the kind a print shop has in a drawer. No illustrations of people.

THE ONE BOLD MOVE: "THE TOUR SO FAR" as a giant stacked woodtype headline on the memory screen, with the past talks listed under it as tour dates (DATE . CITY . VENUE), each with a round rubber-stamp mark showing how it landed ("SOLD OUT" for 5, "GOOD CROWD" for 4, "TOUGH ROOM" for 2). The stamps are slightly rotated, in orange, partly overlapping the text.

SCREEN 1, BUILD A TALK (hero): the new invite at the top as "NEXT SHOW: RIVERSIDE LIBRARY STAFF DAY . 25 MIN . 9 AM". Below it, "TONIGHT'S SET LIST" in the style of a handwritten set list taped to a stage floor, but typeset: 5 numbered songs (segments) with run times, each with a small "why this one" line underneath in italics. The gap is a crossed-out slot that reads "NOTHING ON GIVING FEEDBACK YET" with a hand-drawn orange circle. Primary button styled as a ticket: "SAVE THIS SET".

SCREEN 2, THE MEMORY: the tour poster described in the bold move. 6 dates.

SCREEN 3, ONE SEGMENT: styled like a single track's liner notes: segment title huge, full text below in two columns on desktop, "Played at" with the dates and their stamps, and sources as numbered credits at the bottom.

DEMO CONTENT: speaker "Dana Okafor", workplace trainer. Segments: "The printer that ate my slides", "Three questions before any new tool", "What a bounded pilot looks like", "The $150K chatbot nobody tested", "Monday morning homework". Real sentences, no lorem ipsum.

ALWAYS VISIBLE: a thin orange strip like a poster's "ALL AGES" banner that says "DEMO MODE . SAMPLE SPEAKER"; small "Export my data" and "About" links set like the printer's credit line at the bottom of a poster.

AVOID: cards in a grid, rounded corners, drop shadows, gradients, emoji, more than two ink colors, generic music-app dark mode. Contrast 4.5:1 for body text even on the orange.
```

---

## Prompt 3: Circus calliope

```
Design a web app UI mockup for "Calliope Clew", tagline "Remembers every talk you give, so the next one lands." Show 3 screens, mobile (390px) and desktop (1440px).

THE CONCEPT: a calliope is the steam organ on a circus wagon. The app is a speaker's traveling show. Every past gig is a ticket stub. A new invite is tonight's playbill. Playful and warm, with real craft, never cheesy clip art.

LOOK AND MATERIALS
- Palette: deep showtime red (#8E1F2B) as the main field, cream playbill paper (#F6EBD3), and aged brass (#B8893B) as the only metallic accent, used for rules, borders and the rating punches. Ink text in near-black brown (#2A1A14).
- Type: a Victorian playbill mix, kept disciplined: one ornate display face for big names (like "Abril Fatface" or a tuscan/clarendon style), and one clean serif for reading text (like "Libre Caslon Text" or "Newsreader"). Small caps with wide letter spacing for labels. Two families total.
- Ornaments: thin double brass rules, small fleurons, scalloped edges on stubs. One row of stylized organ pipes (simple brass rectangles, rising in height) used as a header motif only.

THE ONE BOLD MOVE: ratings are hole punches. Each past gig is a cream ticket stub with a perforated tear edge, and a row of 5 small circles along the edge where the conductor punched it: punched-through holes (showing the red background) equal the rating. No stars anywhere.

SCREEN 1, BUILD A TALK (hero): a cream playbill on the red field. Top: "TONIGHT ONLY" small caps, then the invite as the headline billing: "Riverside Library Staff Day", with "25 minutes . New supervisors . 9 AM" underneath. Then "THE PROGRAM": 5 numbered acts (segments), each with title, run time, its punched rating, and a "why this one" line in italics. The gap is an act listed as "INTERMISSION: nothing on giving feedback yet" with a dotted brass outline. Primary button looks like a brass-edged admit-one ticket: "Save this program".

SCREEN 2, THE MEMORY: a fanned or scattered pile of 6 ticket stubs (newest on top, slightly rotated, never overlapping the text), each with venue, date, length, audience, punched rating and a one-line note on the back-style strip.

SCREEN 3, ONE SEGMENT: a single "act" card like a vintage poster for one performer: the segment title as the star billing, the full text below, "appeared at" with small stubs for each talk, and sources listed as "with thanks to" credits.

DEMO CONTENT: speaker "Dana Okafor", workplace trainer. Segments: "The printer that ate my slides", "Three questions before any new tool", "What a bounded pilot looks like", "The $150K chatbot nobody tested", "Monday morning homework". Real sentences, no lorem ipsum.

ALWAYS VISIBLE: a small brass plaque at the top that says "Demo mode . sample speaker"; "Export my data" and "About" set as small caps links in the playbill footer.

AVOID: clowns, cartoon tents, carnival clip art, neon, gradients, emoji, rounded SaaS cards, too many ornaments. It should feel like a beautifully printed playbill, restrained, with one brass accent. Body text 16px minimum, contrast 4.5:1 (check cream text on red).
```
