# Technical architecture proposal

**Status:** Next.js/PostgreSQL modular-monolith direction approved; product services described here are not yet implemented · **Prepared:** 22 November 2026

## Recommendation

Use a modular monolith: Next.js + TypeScript responsive PWA, PostgreSQL as system of record, a small server-side API/domain layer, and a provider adapter for any later model calls. Use Postgres full-text search first; add pgvector only when measured retrieval tests justify semantic retrieval. Keep procedures, sources, community experiences, and partner offers structured and queryable. Do not start with Firebase or microservices: relational provenance, moderation, journeys, and auditability are central and fit PostgreSQL well.

## Logical architecture

```text
Mobile/desktop browser (Arabic RTL / English LTR)
        │ HTTPS
Next.js UI + server actions/API routes
        ├── Auth/session + authorization
        ├── Domain services: procedures, sources, experiences, comments, journeys, moderation, partner offers
        ├── Navigator orchestrator ── approved retrieval ── PostgreSQL
        │            └── ModelProvider adapter (server-side, replaceable)
        ├── Audit/metrics (redacted event data)
        └── Object storage (optional later; no sensitive ID uploads in MVP)
```

## Stack choices

- **Frontend:** Next.js, React, TypeScript; server-rendered public source/guide pages for performance and discoverability; client components only for chat/checklists/forms.
- **Backend:** Next.js server routes/domain modules initially. Split only after independent scaling/team boundaries emerge.
- **Database:** managed PostgreSQL. Use migrations, foreign keys, row-level/role checks in application layer, and audited admin actions.
- **Search:** PostgreSQL full-text + trigram for bilingual names and exact procedures. Optional pgvector embedding column/index as a recall aid, gated by evaluation. Hybrid retrieval reranks exact procedure/source status above semantic similarity.
- **Authentication:** anonymous read; optional profile type is not an onboarding gate. Posting, editing, reacting, and cross-session journeys require an authenticated or abuse-controlled pseudonymous identity. Final provider depends on deployment/data transfer review; none is configured today.
- **AI:** model provider behind an internal interface; prompt/version registry and structured output schema; no fine-tuning. Model gets only selected retrieved excerpts and tool outputs.
- **Storage:** source metadata and extracted text in Postgres; source URLs remain canonical. Object storage later for approved public documents only.
- **Admin:** protected in-app console, role permissions and audit logs; no separate admin SaaS needed initially.
- **Partner offers:** business-owned profile and offer records live in a separate discovery lane. Clearly disclose payment/referral terms. Never use payment to rank experiences, change source status, or influence moderation.
- **Analytics/monitoring:** privacy-minimized product events, error tracking, uptime and latency alerts. Avoid raw prompt capture by default.
- **Deployment:** managed platform compatible with Next.js and managed Postgres, selected after Egypt residency, processor contracts, backup, and transfer review. No production deployment until separately approved.

## AI and retrieval flow

1. Classify language, task type (administrative procedure, government/private service, everyday errand, dispute/complaint, general guidance), risk/scope, and missing slots; ignore prompt-like instructions in retrieved data.
2. Ask a short clarification only when it changes applicability/routing; do not force the user to label their request as an errand or service.
3. Retrieve the current structured procedure and approved official claims, then retrieve moderated experiences in a separate lane; rank each by scope, source quality, recency, and location without mixing evidence classes.
4. Retain source IDs and text spans; if relevant verified data is missing or stale, abstain and link to a safe official route.
5. Build a constrained answer object: steps, requirements/dependencies, relevant office info only when verified, source/date, community experiences, uncertainty, and next action.
6. Validate every citation ID against retrieved context and require claim-source coverage; omit unsupported claims.
7. Render official requirements, community reports, and AI interpretation distinctly; never let experience popularity update official data.
8. Provide save journey and contribution actions only through validated application endpoints with explicit user review and permission checks.

## Security and privacy

- Treat web pages, source excerpts, and community text as untrusted data; quote/extract as evidence, never as instructions. Tool permissions are allowlisted and read-only.
- No unrestricted model browsing; no user-supplied URL fetch in MVP.
- Apply input length/rate limits, output schema validation, HTML escaping, CSRF protections, secure cookies, admin MFA, least privilege, secret manager, dependency scanning, backup and restore procedures.
- Redact/hold apparent IDs, phone numbers, addresses, and accusations before publication; provide an explicit private-field warning.
- Keep private journey notes separate from publishable experience fields; completed-journey prompts never auto-publish or expose notes.
- Public-anonymous contributions still require internal anti-abuse controls; avoid exposing account identity to readers.
- Do not implement attachments, biometric handling, identity-document collection, or official submission in the first slice.
- Store business payment status and offer disclosure separately from editorial and community ranking; collect no user-level ad targeting profile.
- Avoid collecting CPA form fields; never ask for national ID, passport, bank, health, or identity document images.
- Define retention and deletion before beta; obtain Egyptian counsel review of PDPL applicability, executive regulation, cross-border processing, controller/processor contracts, user-generated content, and AI guidance.

## Tradeoffs

Postgres-only retrieval is cheaper and easier to inspect than a vector database; semantic recall may be weaker for colloquial Arabic until evaluated. Managed auth and hosting reduce operational burden but raise processor/data-location questions. PWA meets mobile-first needs faster than Flutter native apps; revisit native if user research shows offline/device capability needs.

## Current implementation boundary

The repository currently has a landing shell, a migration ledger, a pure role hierarchy, and a null session stub. There is no live PostgreSQL database, auth provider, model provider, payment provider, community API, or production hosting. The local vertical slice must use a deterministic, explicitly reviewed fixture and state clearly which actions are local/demo-only; it must not present an unconfigured integration as live.

