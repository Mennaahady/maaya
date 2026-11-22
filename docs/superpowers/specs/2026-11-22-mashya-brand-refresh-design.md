# Mashya brand refresh

**Status:** Task-first layout with the user-approved Ahwa visual tokens/components, 22 November 2026 · **Date:** 22 November 2026

## Intent

Make Mashya's homepage feel unmistakably tied to the supplied logo: lively, local, bold, and human. The current red/black assistant-style shell does not carry the logo's personality and leads with a generic prompt box.

## Goals

- Adopt the attached Ahwa handoff tokens: cream #FEF9EF, ink #371144, plum #782679, coral #F36C51, orange #FD9C5F, sun #FDC763, coral-deep #B94029, lilac #F1E2F1, warm #FDEBDD, white #FFFFFF, hair #EADCC9, and muted #6B4A72.
- Use the supplied unchanged horizontal logo lockup as the brand anchor; use the handoff’s separated source/community surfaces.
- Make the people-first promise the visual lead; make the question prompt a clear next action, not the whole identity.
- Keep English and Egyptian Arabic usable with correct RTL layout, keyboard focus, and readable contrast.

## Design boundaries

- Feature scope follows the updated [PRD](../../PRD.md) and [UX specification](../../UX_SPEC.md), not the earlier single-page shell.
- No unconfigured AI claims, fake testimonials, or invented usage data.
- No gradients beyond the supplied logo asset, no generic chatbot decoration, no AI marker unless a real AI response is present, no government-portal styling.
- Keep demo-only behavior honest: do not claim text is sent, published, or durably saved unless the corresponding service exists.
- No logo redraw that changes supplied lettering or Arabic spelling.

## Approaches

1. **Logo-led journey (chosen):** cream canvas, plum typography and panels, coral/orange accents, and the logo's road/skyline as a restrained visual thread. This best matches the supplied mark and the people-first product.
2. **Street-poster editorial:** oversized type and stacked topic cards with logo art as a crop. More magazine-like, but makes the existing local journey and main action less direct.
3. **Retain red and black:** keep the previous palette and place the logo in the header. This preserves the old color preference but leaves the site visually split from the logo, so it is not selected.

## Implementation choices

- Apply the Ahwa handoff tokens consistently across page ground, text, cards, controls, borders, and focus states; use coral and orange as fills/decoration, not small text.
- Copy the user-provided logo into the project as an unchanged asset and use it in the responsive brand header and/or welcome area; do not reconstruct or alter its lettering.
- Replace abstract sparkles and generic AI decoration with typography, neighborhood imagery, and limited motifs from the road/skyline artwork.
- Keep the home task-first. On mobile, use a five-action bottom navigation for Home, Get Help, Share, Explore, and Journeys. Use a plum-outlined white source block with checked and published dates; use a separate white hairline community surface. Do not render an AI surface until an actual AI integration exists.
- Keep partner offers visually distinct and clearly sponsored; do not let payment affect people's stories or official guidance.
- Keep Next.js/React, English/Arabic direction, responsive behavior, visible focus, and honest demo/integration status. The supplied font families are not bundled; use system fallbacks unless licensed font files are added locally.

## Acceptance

- The logo artwork and page palette look like one coherent brand at desktop and mobile widths.
- The headline and people-first identity are more prominent than the question field.
- Arabic RTL remains readable and correctly arranged.
- No low-contrast button or keyboard-focus regression; no content overlap at narrow widths.
- Existing home-page tests, lint, typecheck, production build, and local preview continue to work.
