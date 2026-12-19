# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Newcomers settling into a new home or neighbourhood in Cairo and Giza (confirmed as the first user for the home screen, 24 November 2026). Mix of Egyptians relocating from another governorate or returning from abroad, and foreign residents. Situation: they have a stack of everyday tasks at once (lease and landlord, electricity and water, internet, school or nursery, residency papers, repairs) and do not know where to start or what will actually be asked of them at the counter. They use a phone, often outdoors or at an office window, in Egyptian Arabic or English.

## Product Purpose
Meshwarmate is a task-first, community-powered, AI-assisted guide to everyday procedures and local life in Egypt. It shows what the official source says (with publisher and check date), what people like the user actually experienced (dated, located, moderated), and an assistant's plain-language summary. These three voices stay visibly separate. Success: the user knows their next step and can tell sourced reference from personal experience.

## Positioning
Dated, located, first-hand accounts next to the official source, never mixed with it. A general Egypt assistant (egypto, Yasmina, Karnak Chat) cannot copy a moderated archive of what actually happened at a branch in a given month.

## Operating Context
Pre-launch concept web app (Next.js). Phase 0 is interviews and a hand-run concierge pilot, then a closed beta of about 200 users in two clusters (Maadi and Sheikh Zayed) with founder-only moderation capped at 100 stories (docs/PLAN.md). Auth, database, and AI provider are not configured. All actions are local demo actions and must say so.

## Capabilities and Constraints
- One source-bounded flow exists: remote general power of attorney for cases (Egyptian citizens, MCIT source dated 7 November 2026). Other situations abstain and say what is verifiable.
- Views: Home, Get help (the Meshwarmate agent), Share an experience, Explore experiences, My journeys. The Meshwarmate agent is the middle navigation button.
- Journeys are session memory only. Shared stories are never published in the demo.
- No fabricated stories, offers, sources, or counts. Synthetic material must be labelled.
- Arabic (Egyptian) RTL and English LTR, switchable, with correct mirroring and Arabic numerals in the Arabic UI.
- Paid local offers (later) must be a separate labelled surface and never affect ranking of guidance or stories.
- Undecided: authentication and persistence model, exact merchant terms, moderation capacity beyond the founder.

## Brand Commitments
- Name: Meshwarmate (meshwar plus mate: an errand buddy), renamed from Mashya (ماشية) on 30 November 2026 after Mashawir was dropped. In Arabic script the app is shown as مشوار alone: "mate" written in Arabic letters reads as ميت ("dead") or مات ("died"), so the Latin name is not transliterated. The approved M mark is not redrawn or recoloured (`public/meshwarmate-mark.webp`). The old lockup (`public/mashya-lockup.webp`) carries the former name and is no longer used; the app shows a temporary typeset wordmark until the final wordmark is drawn.
- Naming caveats still open: the root word Meshwar is used by ride and delivery apps in Egypt and Jordan, and Mashaweer has been an errand service in Egypt since about 2012. No trademark search has been done for Meshwarmate in Egypt, the EU or the US. The name must be kept clearly about paperwork and errands, not rides.
- Palette from the logo: cream `#FEF9EF`, ink `#371144`, plum `#782679`, coral `#F36C51`, orange `#FD9C5F`, sun `#FDC763`, plus deeper coral `#B94029` for text-bearing controls.
- The logo's orange dot and three sparks are the AI's presence. No robot or mascot imagery.
- Egyptian culture shows through language, humour and everyday detail, not pyramids, flags or tourism imagery. No visual implication of government affiliation (no seals, stamps, ministry colours).
- Brand voice: Egyptian, clever, warm, witty, trustworthy. The tone calms down on legal or deadline-sensitive steps.
- The user asked that the interface not look like a typical app (white rounded cards on cream, pill buttons, pastel chips, icon-in-circle grids).

## Evidence on Hand
- Official source for the one flow: https://mcit.gov.eg/ar/Media_Center/Latest_News/News/121620
- Product, UX, moderation, risk and plan docs in `docs/`. Design handoff in `work/handoff-assets` and `mashya-c-handoff/`.
- No real community stories, partner offers, interview data or usage data exist yet. Do not fabricate them.

## Product Principles
1. Show the three voices (official source, AI summary, people's accounts) as visibly different things, by shape and position, not colour alone.
2. Be honest about what is not known or not live; an empty state says so plainly.
3. Task first: the next step is always reachable from the first screen.
4. Never imply government affiliation or official authority.
5. Egypt shows up in the language and the details of everyday life, not in tourist symbols.

## Accessibility & Inclusion
WCAG 2.2 AA target: contrast, keyboard use, visible focus, screen-reader status messages, zoom and reduced motion. Arabic and English are equal citizens, including right-to-left mirroring and mixed-script text.
