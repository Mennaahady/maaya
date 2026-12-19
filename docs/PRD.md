# Product requirements document

**Status:** Proposed MVP · **Prepared:** 22 November 2026

## Product and scope

Meshwarmate (مشوار), a product under MJOAT, is a task-first, community-powered, AI-assisted guide to life in Egypt. Its three connected experiences are **Get Help**, **Share Your Experience**, and **Learn From Others**. Users should leave knowing their next step, the basis for it, and what other people reported. Pilot city and category remain to be validated; coverage must not be implied where evidence is absent.

Core guidance and stories are free. The first revenue test is business-paid local offers, visibly labeled and separated from guidance and community content. No paid ranking of community content and no sale of user data. The offer integration, partner availability and commercial terms are planned, not established; never represent placeholder offers as live.

## Users and entry

Support Egyptian citizens, foreigners residing in Egypt, and visitors or people planning to relocate. Profile type is optional in onboarding or settings and is never required to browse. Ask for nationality, residency, city or circumstances only when needed to answer; avoid unnecessary sensitive information. Arabic and English are supported. Authentication and cross-session persistence requirements remain a product decision; anonymous browsing is required.

Home is mobile-first, with the Arabic heading **عامل إيه النهارده؟ محتاج تخلّص إيه؟** and English equivalent **What do you need to get done today?** A prominent natural-language input and four actions—Get Help, Share My Experience (حصل معايا), Explore Experiences, and My Journeys (مشاويري)—lead to the core tasks. Shortcuts cover government services, legal paperwork, housing, healthcare administration, education, work, business, relocation and everyday life without crowding the screen.

## Get Help and evidence

A user describes a need without first selecting an errand or service. The planned system identifies intent, asks only questions that affect the answer, and retrieves relevant verified official material and moderated experiences. When evidence supports it, it produces a practical plan, documents, dependencies and verified office information, with actual source title, publisher, link and last-verified date. It must never invent requirements, fees, addresses, hours or citations. If evidence is missing, stale or contradictory, say so and offer a safe verification path rather than filling gaps from model memory.

Clearly separate verified official requirements, dated and located community reports, and AI interpretation. Prioritize retrieval by relevance, recency, location and reliability; treat retrieved and contributed content as untrusted and defend against prompt injection. Popularity or confirmation is never official verification. Internal categories include administrative procedures, government and private services, everyday errands, disputes and complaints, and general guidance; topics may have multiple categories and the taxonomy must be extensible.

## Experiences and community

A guided contribution asks what the person tried to accomplish, category, location, institution, approximate date, steps, requested documents, duration, unexpected requirements, outcome and advice. AI may organize the account, but the contributor reviews and approves its text before submission. Submissions require moderation before publication. A public display name or public anonymity may be offered with internal abuse-prevention controls; authors can edit and delete their contributions. Photos and attachments are deferred until appropriate privacy controls exist.

Experience pages show topic, location, institution, approximate date, account, outcome, tips, interactions, comments and last updated date, with a community-reported label. Provide Helpful, **I Experienced This Too (حصل معايا برضه)** with optional location and approximate date, **My Experience Was Different (حصل معايا غير كده)** with an account of the difference, comments, and Report/Outdated. Contradictions are valid reports to review, not automatically errors. Signals are not proof of official correctness.

Threaded comments support bounded depth, replies, author edit and deletion, Helpful, reporting, moderation and pagination; they may reference a relevant step. Include spam and abuse controls, sensitive-information redaction, review of potentially defamatory accusations, outdated flags, source verification, and auditable moderation actions. Define user, moderator and administrator permissions; moderators can hold, redact, publish, flag or remove submissions with actor, time and reason recorded. No public user trust score.

## Journeys and privacy

Users can save procedures, create personalized checklists, mark progress, add private notes and revisit journeys. Notifications about relevant updates are planned only where supported. On completion, invite **خلصت مشوارك؟ احكيلنا حصل معاك إيه.** A journey may seed a contribution only through explicit review and approval; private notes and personal data are never published automatically. Saving across sessions depends on the unresolved account/persistence decision. Do not require identity documents or national IDs for guidance.

## Quality, delivery and acceptance

- Arabic RTL and English LTR, including mixed-script content, are supported; human review is required for Arabic legal and administrative material. Meet WCAG 2.2 AA as a target, including keyboard, screen reader, contrast, zoom, focus and reduced motion; work on low-bandwidth mobile connections.
- Protect data in transit and storage, restrict privileged access, minimize collection, and define deletion, export, retention, consent and incident response with Egyptian legal review before public beta. Avoid logging raw sensitive narratives by default.
- Treat retrieval, source verification, AI, moderation, notifications, offers and persistence as planned capabilities unless independently established by the implementation. Demo or synthetic content must be labeled; empty states must not imply real activity, official verification or partner availability.
- A complete vertical slice is: ask for help → receive source-backed guidance or an honest limitation → save a checklist → complete a journey → review and submit an experience → moderation before publication → community interaction. Validate permissions, source attribution, moderation, localization and accessibility before launch.
- Never submit information to a government service on a user's behalf. Legal representation, individualized legal entitlement decisions, handling identity/passport/medical documents, public reputation scores, user-to-user direct messages, private-group scraping and autonomous source approval are outside MVP scope.

## Decisions pending

Pilot category and city, account and cross-session persistence model, contribution/edit/deletion moderation rules, exact notification support, and offer-partner integration and commercial terms require decisions. Validate the demand for dated local stories and sustainable source maintenance before expanding coverage.

## Product artifacts

- [User journeys](USER_JOURNEYS.md)
- [UX specification](UX_SPEC.md)
- [Database schema](DATABASE_SCHEMA.md)
- [Community moderation specification](COMMUNITY_MODERATION_SPEC.md)
- [Monetization research](MONETIZATION_RESEARCH.md)
- [Implementation status](IMPLEMENTATION_STATUS.md)
- [MVP scope](MVP_SCOPE.md)
