# Mashya (ماشية) — Direction C "The Ahwa": design handoff

Mashya is an AI-assisted, community-driven guide to everyday bureaucracy in Egypt. Arabic (Egyptian) and English, full RTL and LTR. It is not a government service and must never look like one.

## Files

- `mockup.html` — self-contained visual reference. Open it in a browser. Screens are rendered by one JS template per language, so the Arabic and English versions always match. Use the Both / العربية / English toggle at the top.
- `assets/logo-original.webp` — the approved logo (do not redraw or recolour).
- `assets/logo-lockup.webp` — cropped horizontal lockup (mark plus wordmark).
- `assets/logo-mark.webp` — cropped M mark with sparks.

All text, names, places, counts and quotes in the mockup are invented placeholders. Do not ship them, and do not invent official requirements, fees or timelines.

## Screens in the mockup (5 of 8)

Welcome, Home, Ask (AI), Experience detail with comments, Share an experience (review step).

Not designed yet: Procedure detail, My Journeys (مشاويري), Profile and settings. Follow the same tokens and components. Do not invent a new visual language for them.

## Core idea

People first. The feed is the front door, and the AI is a helpful guest, not the host. The AI's signature is the logo's orange dot with three sparks. There is no mascot and no robot imagery.

## Three voices rule (most important design constraint)

Official source, AI synthesis and community experience must be distinguishable by shape, surface and typography, not only colour.

| Voice | Surface | Marker |
|---|---|---|
| AI | Lilac surface `#F1E2F1`, rounded, one flat corner at the start | Orange dot with sparks, tag "AI, not an official source" |
| Official source | White block, 2px plum outline | Label "FROM THE SOURCES", date of last check |
| Community | White card, 1.5px warm hairline | Author, place and month, handwritten pull-quote |

The AI never speaks inside a human card. A human story never uses the lilac surface.

## Design tokens

```css
:root {
  /* brand, sampled from the logo file */
  --cream:  #FEF9EF;  /* page ground */
  --ink:    #371144;  /* all text */
  --plum:   #782679;  /* AI, links to sources, selected states */
  --coral:  #F36C51;  /* avatars, thread lines, fills only */
  --orange: #FD9C5F;  /* fills only, AI dot gradient end */
  --sun:    #FDC763;  /* logo only */

  /* derived */
  --coral-deep: #B94029;  /* buttons, links, small coral text */
  --lilac:  #F1E2F1;  /* AI surface */
  --warm:   #FDEBDD;  /* chips, voice player, continue card */
  --card:   #FFFFFF;
  --hair:   #EADCC9;  /* card borders, dividers */
  --muted:  #6B4A72;  /* secondary text */

  /* shape */
  --r-card: 22px; --r-block: 16px; --r-pill: 999px; --r-input: 999px;
  --space: 4px;          /* scale: 4 8 12 16 24 32 */
  --border: 1.5px;       /* hairline borders; 2px for emphasis */
}
```

Contrast (computed, WCAG): ink on cream 15.1:1, muted on cream 7.0:1, plum on lilac 7.2:1, plum on white 8.9:1, white on coral-deep 5.5:1, coral-deep on cream 5.2:1.

Do not use `--coral` or `--orange` as text colour (2.8:1 and 2.0:1 on cream). Use them for fills, avatars and decoration only. Never put small text on them.

The sunset gradient exists only in the logo mark, the splash and the AI dot (`linear-gradient(135deg, #F36C51, #FD9C5F)`). Everything else is flat colour.

Dark mode is not designed. The logo exists only on cream. Do not auto-invert.

## Typography

- Display and headings: Baloo Bhaijaan 2, 700 and 800 (rounded, Arabic and Latin, matches the wordmark).
- Body and UI: Cairo 400, 600, 700, 900 (Arabic and Latin).
- Handwritten pull-quotes only: Aref Ruqaa 700, 18px and up, never for instructions.
- Load from Google Fonts, or self-host with `font-display: swap` and a fallback stack ending in `system-ui, sans-serif`.

The mockup is drawn on a 300px phone, so its sizes read small. Production scale (recommended):

| Role | Size / line-height | Font |
|---|---|---|
| Display (welcome) | 32 / 1.2 | Baloo Bhaijaan 2 800 |
| H1 | 28 / 1.25 | Baloo Bhaijaan 2 800 |
| H2 | 22 / 1.3 | Baloo Bhaijaan 2 800 |
| Body | 16 / 1.6 (Arabic 17 / 1.8) | Cairo 400 |
| UI label, button | 14 / 1.4 | Cairo 700 |
| Caption | 12 / 1.4, never below | Cairo 600 |
| Pull-quote | 20 / 1.7 | Aref Ruqaa 700 |

## Components

- `AppShell`: cream ground, safe-area padding, bottom `BottomNav` on mobile.
- `BottomNav`: five items, in this order and mirrored automatically in RTL: Feed (القعدة), Ask (اسأل), Share (احكي), Journeys (مشاويري), Me (أنا). Share is a raised circular button in `--coral-deep` with a plus icon. Active item uses `--plum`.
- `AskBar`: pill input with the `AiDot` at the start and a mic at the end.
- `AiDot`: orange gradient dot, 14px, with three plum sparks above and to the end side. States: `idle` (sparks static at 60 percent) and `thinking` (sparks pulse, staggered).
- `AiSurface`: lilac block, header with `AiDot` and name, body text, optional quick-reply chips. Always accompanied by an "AI, not an official source" tag when it answers a question.
- `SourceBlock`: outlined plum block. Label, short text, numbered steps, date of last check. The date is required data, never optional.
- `PeopleBlock`: white card, label "WHAT PEOPLE SAY" with count, one pull-quote, and a split such as "4 had the same, 2 differed".
- `StoryCard`: author avatar, name, place and month, topic chip, pull-quote, optional `VoicePlayer`, last-confirmed line, `ReactionPair`.
- `VoicePlayer`: pill with play button, waveform, duration. Voice notes are transcribed and structured by AI, then approved by the author before publishing.
- `ReactionPair`: two equal-weight outlined buttons, "I experienced this too" (حصل معايا برضه) and "My experience was different" (حصل معايا غير كده), each with a count. Counts are context, never a ranking signal. Do not sort by them and do not show a single score.
- `DifferentThread`: stories that differed, threaded beside the original with a dashed coral start-side line. Not buried under comments.
- `CommentThread`, `ReportOutdatedLink` (coral-deep underlined, flag icon), `CommentInput`.
- `JourneyContinueCard`: warm card, title, 4px plum progress hairline, and a sentence ("3 of 7. Next: copy of your ID"). No points, streaks or celebrations.
- `ShareDraftCard`: dashed plum border. Editable rows (Goal, Where and when, What happened, Outcome, Advice), an optional "Extra requirement" tag, a privacy toggle (show my name), and two buttons: Publish and Keep talking. Nothing publishes without explicit approval.
- `WelcomeScreen`: logo lockup, one-line tagline, three one-line value points, Get started, "Continue without an account", language switch, and the line "Mashya is not affiliated with any government body."

## Navigation architecture (Next.js App Router suggestion)

```
/welcome
/                      home feed (القعدة)
/ask                   new thread
/ask/[threadId]
/stories/[id]          experience detail, comments, different-experience thread
/share                 conversational share flow, then review card
/journeys              (not designed yet)
/journeys/[id]
/procedures/[slug]     (not designed yet)
/me                    profile and settings (not designed yet)
```

Locale via a `[locale]` segment or a cookie (`ar-EG`, `en`). Set `<html lang dir>` from the locale.

## Responsive behaviour

- Under 768px: single column, bottom nav, sheets rise from the bottom.
- 768px and up: navigation becomes a side rail on the start edge (right in RTL). Content column max 680px.
- 1100px and up: Ask becomes two panes: AI answer and sources on the main side, "what people say" in a second column. The community column stays visually separate, never merged into the AI text.
- Touch targets at least 44px.

## RTL and bilingual rules

- Use logical CSS properties only: `margin-inline`, `padding-inline`, `inset-inline-start`, `border-start-start-radius`, `text-align: start`.
- Mirror directional icons (back, forward arrows). Do not mirror the play triangle, the logo, waveforms, or phone numbers.
- Do not mirror the logo lockup. The Arabic UI needs a separate Arabic-first lockup (ماشية large). This does not exist yet.
- Numerals: Arabic-Indic in the Arabic UI via `Intl.NumberFormat('ar-EG')`, Western in English.
- Wrap mixed-direction snippets in `<bdi>` (institution names, document names, reference numbers).
- Always show the Arabic institution and document name next to the English, copyable, so foreign residents can show it at a counter.

## Motion

- AI sparks pulse for about 1.6s per cycle, staggered 0.2s, only while the AI is working. Opacity only.
- Transitions 150 to 250ms, ease-out. Sheets slide, cards fade in.
- A "me too" reaction adds the user's avatar to a small stack with a short fade.
- No confetti, no streak effects. Completion is a quiet state change.
- Respect `prefers-reduced-motion`: sparks stay static, transitions become instant.

## Accessibility

- Text colour is `--ink` or `--muted` on cream, white or `--warm`. Contrast values are above.
- Colour is never the only signal. AI, source and community differ by surface, outline, label and icon.
- Visible focus ring: 2px `--plum` outline with 2px offset, on every interactive element.
- Voice notes always have a transcript. Waveforms are decorative.
- The AI dot and sparks are `aria-hidden`. State is announced through live text ("Checking sources and people's stories").
- Set the `lang` attribute on every language switch so screen readers pick the right voice.
- Uncertainty is stated in words, never as a percentage.

## Content and trust rules

- "Verified" needs a real process behind it. Show source, date of last check and who checked. Do not show a badge without that data.
- Community content is labelled as people's accounts, not official information.
- Mashya must never imply government affiliation. No flags, seals, stamps, ministry colours, or the civic building from the logo used on its own.
- Tone: warm, witty, Egyptian Arabic in browsing contexts. On legal or deadline-sensitive steps, switch to a calm, plain register automatically.

## Suggested data shapes

```ts
type Experience = {
  id: string; procedureId: string; institution: { ar: string; en?: string };
  governorate: string; occurredOn: string;            // month precision is enough
  goal: string; steps: string[]; unexpected: string[]; outcome: string; advice?: string;
  author: { id: string; showName: boolean };
  voiceNoteUrl?: string; transcript?: string;
  lastConfirmedAt?: string;
  reactions: { matched: number; different: number };
  status: 'draft' | 'published' | 'flagged_outdated';
};
type Source = { url: string; title: string; checkedAt: string; checkedBy: string };
```

## Open decisions

1. Arabic-first logo lockup and a simplified app icon (the mark's landmarks blur below about 32px).
2. Who verifies sources, how often, and how that appears in the UI.
3. Moderation capacity for community stories, which is the main hidden cost of this direction.
4. Dark mode.
5. Remaining screens: Procedure detail, My Journeys, Profile and settings.
