# Decisions and open questions

**Status:** Recommendations, not founder-approved decisions · **Prepared:** 22 November 2026

## Proposed decisions

| ID | Proposal | Rationale | Alternatives considered | State |
|---|---|---|---|---|
| D1 | Mashya is task-first, community-powered, and AI-assisted: help people complete procedures/errands, share what happened, and learn from others. | The companion should make the next step and its source clear while keeping real people central; it is not a generic chatbot or government portal. | Chatbot with a social feed; official-service replacement; forum only. | Approved in founder-provided brief, 22 November 2026 |
| D2 | Responsive bilingual web/PWA first. | Fast iteration and shareable links; native app has no validated need yet. | Flutter native from day one. | Approved 22 November 2026 |
| D3 | Next.js/TypeScript + PostgreSQL modular monolith. | Familiar, maintainable relational provenance and moderation. | Firebase-centric stack; microservices. | Approved 22 November 2026 |
| D4 | Postgres full-text first; evaluate pgvector before adding. | Lowest complexity; inspectable, measurable retrieval. | Hosted vector DB at launch. | Approved 22 November 2026 |
| D5 | No user document/photo uploads until privacy controls are designed; Mashya never submits a government transaction for the user. | Reduce identity-data exposure and avoid acting as a legal/government representative. | Secure file intake or official integration later, after review. | Approved hard MVP boundary |
| D6 | Keep people and lived experience at the center; label anecdotes and supporting references; manually moderate early reports. | Prevent anecdote from becoming policy; build trust. | Automated community publishing. | Approved 22 November 2026 |
| D7 | Mashya's core brand is deep plum/purple, sunset orange/coral, and warm cream, using the supplied logo. | Match the founder-provided identity while keeping the interface friendly and locally grounded. | Previous red/black palette. | Approved 22 November 2026 |
| D8 | User profile type is optional and can be set after browsing: Egyptian citizen, foreign resident, or visitor/future mover. | Avoid a gate before users can explore; collect context only when it changes applicability. | Mandatory onboarding. | Approved in founder-provided brief, 22 November 2026 |
| D9 | First revenue test is business-paid local offers/profiles, clearly separated and labeled; core help/stories remain free. | Monetize local discovery while keeping payment out of experience ranking and editorial trust. | Journey Packs first; paid consumer subscription first; booking commissions first. | Selected by founder, 22 November 2026 |
| D10 | Use an extensible multi-category model for procedures, services, errands, disputes, and general guidance. | Users should describe the task naturally without classifying it first; a procedure can span categories. | Fixed one-category taxonomy. | Approved in founder-provided brief, 22 November 2026 |
| D11 | Wedge is "settling in": moving into a new home or neighbourhood in Greater Cairo (lease, utilities, internet, school, residency registration, local services). Procedure coverage in Cairo and Giza; recruit in Maadi and Sheikh Zayed first. | One cohort tests both the free guide and the first revenue test, and gives natural contributors. | Expat residency only; trusted-person marketplace first; tourists and restaurants. | Delegated to assistant by founder, 24 November 2026. Review with the first 10 interviews. |
| D12 | Validate before building: interviews, lawyer, seed content and a hand-run concierge come before the schema, login and AI provider. | The moat is real first-hand data, not an answer bot, and the legal answers decide hosting and provider choices. | Build the schema and login first, as in the earlier roadmap. | Proposed 24 November 2026 |
| D13 | Closed-beta moderation is founder-only with a cap of 100 published stories and no public comments. A second reviewer is required before public launch. | Comments are the largest moderation load for one person. | Open comments with automated filtering. | Proposed 24 November 2026 |
| D14 | Freeze `apps/mobile_flutter` until the web version shows traction. | D2 already chose web first. | Maintain two front ends. | Proposed 24 November 2026 |

## Architecture decision records (initial)

- **ADR-001: Modular monolith.** One deployable application with clear domain modules; simplest operations for solo founder. Revisit when independent scaling/team ownership is real.
- **ADR-002: Postgres as source of truth.** Relational references make provenance, versioning, reports, and audit consistent. Add search infrastructure only for demonstrated gaps.
- **ADR-003: Model-provider adapter.** Application owns retrieval, policy, schema, and citations; provider is replaceable behind interface. No custom model training in MVP.
- **ADR-004: External handoff.** No government integration or submission; product prepares user and links to official route.

## Remaining decisions requiring founder input

1. ~~After the first official-source workflow, which task/category should be piloted next and in which city?~~ Proposed: D11 (settling in, Cairo and Giza). Confirm after the first interviews.
2. What auth and cross-session persistence model should be used for journeys, notes, edits, and posting?
3. What exact paid-offer terms, pricing, and merchant validation threshold should govern a local pilot?
4. What edit, delete, appeal, and notification policies should apply to published experiences and comments?
5. What local moderation and content-review capacity is available before any public community launch?

## Research snapshot

The CPA app already provides consumer information and advice, rights/complaint mechanisms, complaint submission, and follow-up. This is significant overlap with the initial wedge; do not launch as a complaint-prep app. [CPA app listing](https://play.google.com/store/apps/details?id=cpa.idsc.gov.eg). Expat.com also has an Egypt living guide and peer forum; treat it as an adjacent substitute, not proof of an exact clone. [Guide](https://www.expat.com/en/guide/africa/egypt/) · [Forum](https://www.expat.com/en/forum/africa/egypt/).

Market evidence remains early: official complaint channels exist, while Reddit and social groups show anecdotal relocation and bureaucracy discussion, but these are not proof of addressable demand or competitor share. Treat “fragmented and hard to trust” as a validation hypothesis. For any forum research, review privacy/terms and do not scrape private groups. Egypt's current AI trust guidelines are available from [MCIT](https://mcit.gov.eg/en/Publication/Publication_Summary/17629). Legal review remains necessary for PDPL and cross-border data handling.



