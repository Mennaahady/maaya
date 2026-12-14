---
name: Ma’aya
description: A road, not a feed. Plum arches and a dashed winding road with stops, in the logo's own colours.
colors:
  cream: "#FEF9EF"
  ink: "#371144"
  plum: "#782679"
  coral: "#F36C51"
  orange: "#FD9C5F"
  sun: "#FDC763"
  coral-deep: "#B94029"
  lilac: "#F1E2F1"
  warm: "#FDEBDD"
  card: "#FFFFFF"
  hair: "#EADCC9"
  muted: "#6B4A72"
  peach: "#FBD7C3"
  sun-tint: "#FFEFC4"
  on-ink: "#EBDDF0"
typography:
  display:
    fontFamily: "Lalezar, system-ui, sans-serif"
    fontSize: "clamp(46px, 13.5vw, 76px)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "normal"
  headline:
    fontFamily: "Lalezar, system-ui, sans-serif"
    fontSize: "clamp(30px, 7vw, 40px)"
    fontWeight: 400
    lineHeight: 1.15
  title:
    fontFamily: "Lalezar, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1.25
  body:
    fontFamily: "Cairo, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  body-large:
    fontFamily: "Cairo, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.6
  label:
    fontFamily: "Cairo, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 800
    lineHeight: 1.2
  quote:
    fontFamily: "Aref Ruqaa, Cairo, serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.8
rounded:
  sharp: "4px"
  sm: "8px"
  button: "10px"
  arch-sm: "28px 28px 8px 8px"
  arch-md: "36px 36px 10px 10px"
  arch-lg: "44px 44px 0 0"
  bubble: "30px 30px 30px 4px"
spacing:
  xs: "8px"
  sm: "14px"
  md: "20px"
  lg: "28px"
  xl: "44px"
components:
  button-primary:
    backgroundColor: "{colors.coral-deep}"
    textColor: "{colors.card}"
    rounded: "{rounded.button}"
    padding: "0 22px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.ink}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0 22px"
    height: "52px"
  button-on-dark:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    height: "52px"
  hero-field:
    backgroundColor: "{colors.plum}"
    textColor: "{colors.cream}"
    rounded: "{rounded.arch-lg}"
    padding: "28px 20px 30px"
  ask-panel:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.ink}"
    rounded: "{rounded.arch-sm}"
    padding: "18px"
  assistant-block:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
    rounded: "{rounded.arch-md}"
    padding: "22px 20px"
  source-panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sharp}"
    padding: "22px 20px 20px"
  people-panel:
    backgroundColor: "{colors.peach}"
    textColor: "{colors.ink}"
    rounded: "{rounded.bubble}"
    padding: "22px"
  tab-bar:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
    rounded: "24px 24px 0 0"
  tab-agent:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.arch-md}"
    width: "68px"
    height: "70px"
  start-row:
    textColor: "{colors.ink}"
    typography: "{typography.body-large}"
    height: "60px"
---

# Design System: Ma’aya

## Overview

**Creative North Star: "The Ahwa Road"**

Ma’aya is a road, not a feed. Each screen is a field of colour with a winding road and stops on it. The only container shape is the arch from the logo's m humps: large top corners, small bottom corners. A committed plum and ink shell (hero field, side rail, tab bar, the assistant's voice) frames a cream working ground. Sun yellow means "you are here". The material is a neighbourhood café: dashed paths between tables.

Density is calm and phone-first. Controls are standard (rectangular buttons, native inputs, ruled rows) and reshaped by the system, not replaced by custom widgets. Arabic RTL and English LTR are equal: all geometry uses logical properties and the road and sparks mirror.

The system rejects, as confirmed by the user and PRODUCT.md: white rounded cards on cream, pill buttons, pastel chips, icon-in-circle grids, and any government cue (seals, stamps, ministry colours).

**Key Characteristics:**
- Arch-topped panels are the single container silhouette.
- Three voices are separated by shape and position, never by colour alone: assistant = ink arch, source = ruled white panel, people = peach speech bubble.
- One signature move, the Road, carries steps, journeys and the help result.
- Flat, no soft shadows. Depth comes from colour fields and ink rules.
- The logo's dot-and-three-sparks is the only AI presence. No robot or mascot.

## Colors

A logo-sampled palette: deep plum-ink structure, warm sunset accents, cream ground.

### Primary
- **Plum** (#782679): hero field, completed road stops and path, focus ring on cream, caret, checkbox accent.
- **Ink Aubergine** (#371144): body text, tab bar, side rail rows, assistant block, all 2px rules and outlines.

### Secondary
- **Sun Yellow** (#FDC763): besides the sun in the logo, the "you are here" stop (with a 45% halo), current tab, on-dark button, text selection, focus ring on dark surfaces.
- **Deep Coral** (#B94029): the only fill for primary buttons and the colour of text-bearing links and step numbers. Chosen for text contrast.

### Tertiary
- **Coral** (#F36C51) and **Orange** (#FD9C5F): decoration only (AI dot gradient). Never behind text.

### Neutral
- **Cream** (#FEF9EF): page ground, ask panel, the agent button's row on the wide rail.
- **Paper White** (#FFFFFF): source panel and writing field only.
- **Peach** (#FBD7C3): people's panel.
- **Warm Wash** (#FDEBDD), **Lilac Notice** (#F1E2F1), **Sun Tint** (#FFEFC4): note tag, notice strip, hover wash.
- **Hairline Sand** (#EADCC9): unfinished road dashes.
- **Muted Mulberry** (#6B4A72): secondary text, done steps.
- **On-Ink Lilac** (#EBDDF0): text on ink surfaces.

### Named Rules
**The Sun Means Here Rule.** Sun yellow marks the current stop, current tab and the primary action on dark. It is never decoration elsewhere.

**The Three Voices Rule.** Assistant, source and people each keep their own silhouette and fill. A new surface may not borrow one voice's shape for another's content.

## Typography

**Display Font:** Lalezar (one weight, 400; system-ui fallback). Baloo Bhaijaan 2 stays for the wordmark only. Headlines carry a screen: no paragraph of explanation under them (the founder, 13 December 2026).
**Body Font:** Cairo (400, 600, 700, 800; system-ui fallback)
**Quote Font:** Aref Ruqaa (400, 700)

**Character:** A rounded display face that matches the wordmark, over a clean Arabic-capable text face, with a calligraphic hand reserved for what people actually said. All three cover Arabic and Latin.

### Hierarchy
- **Display** (800, clamp(34px, 10vw, 56px), 1.08): the hero question, cream on plum.
- **View title** (800, clamp(30px, 8vw, 44px), 1.15): non-home view headings.
- **Headline** (800, clamp(24px, 5vw, 32px), 1.15): section h2.
- **Title** (800, 20-22px, 1.25): h3, source and people headings, the assistant's spoken line (`say`).
- **Body** (400, 16px, 1.6; Arabic 1.85): default text. Lede 17px capped at 56ch.
- **Body large** (600-700, 17-19px): road stop text, starting-point rows (18px, 700).
- **Label** (800, 12-13px): note tags, paid flag, source line. Never letter-spaced; Arabic forces `letter-spacing: normal`.
- **Quote** (Aref Ruqaa 700, 21px, 1.8): people's quotes only.

### Named Rules
**The Hand Is Theirs Rule.** Aref Ruqaa appears only inside a person's quoted words. Never for headings, buttons or the assistant.

## Layout

Phone-first single column. Home hero runs full-bleed; every other home block and all non-home views sit in 20px side gutters, 44px between home blocks, 22px between sections on other views. Stage reserves 130px at the bottom for the tab bar.

At 960px and up the chrome becomes a sticky plum side rail in the hero's arch shape (296px column, 12px inset), with the same five items; content is a column capped at 980px with 40px side padding. The hero becomes two columns (headline, ask panel, min 340px to 440px). Content uses logical properties throughout (`inset-inline`, `padding-inline-start`) and the road path mirrors under `[dir="rtl"]`. Touch targets are 44px minimum (selects), 52px for buttons and tabs, 60px for list rows.

Spacing in use: 8, 10, 14, 18, 20, 22, 28, 44px. No strict base unit is enforced in the build.

## Elevation & Depth

Flat. Surfaces separate by colour field (plum, ink, cream, peach, white) and by 2px ink rules. The only shadow-like device is the sun halo ring around the current road stop (`box-shadow: 0 0 0 5px rgba(253, 199, 99, .45)`) and a 3px sun ring on the active agent button; both are state indicators, not elevation. The agent button rises above the tab bar by geometry (negative margin), not by shadow.

### Named Rules
**The Flat Field Rule.** No blur shadows. A new surface gets depth from a colour change or an ink rule.

## Shapes

The arch is the one silhouette: large top corners, small bottom corners, taken from the logo's m humps. Scale: hero 44px (56px desktop) top, assistant 36px, ask panel 28px, tab bar 24px, brand plate 36px (desktop), agent button 36px. Bottom corners stay 4 to 12px. People's panel inverts it into a speech bubble (30px with a 4px tail corner at bottom-start). Source panel is nearly square (4px) with a 2px ink border, like a document. Buttons are rectangles (10px); fields and selects 4 to 8px. Pills and circles appear only as road stops (22px circle, 3px ink border) and the AI dot.

The tile band and the sunrise were removed on 1 December 2026: together with the road, the dashes and the arches they made each screen too crowded with pattern. The road and the arches carry the identity; do not add a repeating border or a hero illustration back without removing something else.

On 8 December 2026 the user asked for a home screen that is less static and picked a moving road: the mark's sun rising, a coral road with a moving lane and a cream microbus, in the hero only. It is the one authored moment. On 14 December 2026 the user asked for livelier waiting: the same microbus drives a short strip of that road while an AI answer or a map search is fetched, after half a second, with no words of its own. The headline arrives word by word, and up to three suggestions sit under the ask box. The picture stops on tap, while someone is typing, when it is off screen, and entirely under reduced motion.

## Components

### Buttons
- **Shape:** rectangle, gently squared (10px), 52px tall, 22px side padding, Cairo 800 16px.
- **Primary:** deep coral fill, white text; hover flips to ink.
- **Ghost:** transparent, 2px ink outline; hover fills sun tint.
- **On dark:** sun fill, ink text; hover cream. Used inside plum or ink fields.
- **Focus:** 3px plum outline, 3px offset; sun on plum and ink surfaces.

### Starting-point rows
Ruled list: 2px ink top rule, 1.5px ink 28% separators, 60px rows, 18px 700 text, plum arrow glyph at the end, sun-tint hover. No cards.

### Ask panel (input)
Cream arch (28px top) inside the hero. Textarea has no box: transparent with a 2px ink bottom rule, 18px text. Note tag (warm wash, 4px radius, 12px 800) sits at the end of the voice line.

### Navigation
Mobile: ink tab bar, 24px arched top, five equal columns, 12px 700 labels, current tab in sun. The middle item is the Ma’aya agent: an ink arch (68 by 70px, no border) raised 34px above the bar. Its face is the ink of the bar and of the logo mark, so it reads as one hump carrying the mark. Desktop: same five items as ink arch rows on the plum rail, each with a hard unblurred edge; the current row is sun with ink text over a coral edge, and the agent row looks like the others. Language select: 2px ink outline, 8px radius, 44px tall.

### Assistant block
Ink arch (36px top, 10px bottom), cream text, spoken line in Lalezar 22px, options as 2px cream-45% outlined rows that fill cream when selected. Carries the AI dot with sun sparks. Motion: sparks ping on `data-state="thinking"` only, and only when motion is allowed.

### Source panel
White, 4px radius, 2px ink border. Title, numbered steps (Arabic-Indic numerals in Arabic), a muted source line with a deep-coral link. Reads as a document.

### People panel
Peach bubble, 30px radius with a 4px tail corner. Quotes in Aref Ruqaa. A dated "you" strip is separated by a 2px ink top rule. Notices inside use the lilac strip (6px radius).

### Partner surface
Transparent with a 2px dashed ink border and a sun "Paid partner" flag (Arabic «شراكة مدفوعة»), so it cannot be mistaken for guidance. It lives on the Partners screen, reached from the outlined Partners button in the header on every screen. It says what the business offers, and offers a call. No explaining line sits under the heading or on the card. The business’s own logo, in its own colours and 220px wide, stands as the card’s title and opens its website outside the app; it spells the name, so the name is not typed beside it.

### The Road (signature)
An ordered list of stops. Each stop is a 22px circle with a 3px ink border; the path to the next stop is a 6px round-cap dashed curve (dash 1, gap 13) in hairline sand, alternating left and right so it winds. States: done = plum dot, solid plum path, struck-through muted text; here = sun dot with halo, ink dashed path; todo = cream dot. Checkable stops are native checkboxes restyled as the dot, with a drawn cream tick. Used for the help result (ask, source, people), journeys, and the home starting road. On first appearance the road lays down stop by stop (700ms ease-out, 160ms stagger), disabled under reduced motion.

## Do's and Don'ts

### Do:
- **Do** give every new container the arch (large top corners, 4 to 12px bottom corners) unless it is a source (near-square, ruled) or people (speech bubble).
- **Do** keep deep coral (#B94029) as the only button fill; use ink, plum and sun for state.
- **Do** build steps, journeys and sequences as Road stops.
- **Do** use logical CSS properties and mirror directional art under `[dir="rtl"]`.
- **Do** keep 2px ink as the rule and outline weight.
- **Do** honour reduced motion: transitions collapse to near-zero and the road does not animate.

### Don't:
- **Don't** put content in white rounded cards on cream, pill buttons, pastel chips or icon-in-circle grids.
- **Don't** use blurred drop shadows or gradients on surfaces; the only gradient is the AI dot (coral to orange).
- **Don't** use coral or orange behind text, or yellow outside "here" and on-dark action.
- **Don't** recolour, redraw or crop the approved logo files.
- **Don't** use seals, stamps, ministry colours or tourist symbols (pyramids, flags).
- **Don't** use Aref Ruqaa outside people's quotes.
- **Don't** let the assistant, source and people shapes cross over.
