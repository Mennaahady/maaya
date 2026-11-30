# Initial database schema

**Status:** Product-model proposal aligned with the Meshwarmate core-platform brief; not yet applied to a live database.

## Core entities

| Entity | Key fields and purpose |
|---|---|
| `users` | `id`, auth subject, preferred language, created/deleted timestamps; avoid collecting legal identity. |
| `profiles` | user, optional profile type (`citizen`, `resident`, `visitor_or_future_mover`), language, optional coarse area; never require before browsing. |
| `roles` / `user_roles` | scoped `admin`, `editor`, `moderator`; explicit assignment and audit. |
| `categories` | extensible hierarchical slug, bilingual labels, category kind, active flag. |
| `procedures` | bilingual title/summary, task type, audience scope, status, review owner, next review date. |
| `procedure_categories` | many-to-many mapping so one procedure can appear in several categories. |
| `procedure_versions` | immutable procedure version, applicable profiles/location, status, publication/review dates. |
| `procedure_steps` | version, ordering, condition expression, bilingual instructions, source-claim references. |
| `requirements` | version, requirement kind, description, condition, evidence type, source claim. |
| `sources` | publisher, title, canonical URL, language, source type, authority tier, status, access date, last verified, next review, reviewer. |
| `source_versions` | source ID, fetched/checked time, content hash, captured relevant text, change note; avoid copying restricted material beyond permitted use. |
| `source_claims` | procedure/version, claim text, exact source span/section, validity interval, reviewer, confidence/status. |
| `locations` | entity/branch, governorate, city/district, address/contact, coordinate optional, source and verification date. |
| `experiences` | author nullable/pseudonymous, procedure/category, coarse location, approximate event date, narrative, structured documents requested/outcome/delay, status, created/updated. |
| `experience_responses` | experience, author, response type (`experienced_too`, `different`), optional coarse location/date, moderation status. |
| `experience_reactions` | experience, user, reaction type (`helpful`); unique per user/experience/reaction. Counts are not truth signals. |
| `comments` | experience, author, optional parent comment, optional referenced step, body, status, timestamps, bounded depth. |
| `comment_reactions` | comment, user, reaction type (`helpful`), unique per user/comment/reaction. |
| `reports` | target type/id, reason, details, status, reporter, timestamps. |
| `moderation_actions` | target, action, reason, moderator, before/after references, timestamp. |
| `checklists` / `checklist_items` | optional user/session owner, procedure/version, circumstance snapshot minimized, completion state, dependencies. |
| `business_profiles` | merchant owner, business name/contact, broad service area, verification/review status, terms acceptance. |
| `partner_offers` | business, category/coarse location, offer, validity window, paid/referral disclosure, status, destination link, campaign terms. Separate from procedure answers and experience ordering. |
| `partner_events` | offer, event type (impression/click/redemption), timestamp and minimal non-user-identifying attribution. |
| `notification_preferences` | user, opt-in channels, topics, quiet settings; optional and disabled until a delivery service is configured. |
| `conversations` / `messages` | consented session/user, language, timestamps; minimize retention and redact PII. Separate evidence citations from message text. |
| `message_citations` | message, source or experience ID, cited chunk/span, evidence type. |
| `feedback` | answer/session, helpfulness and issue category, optional text, model/retrieval versions. |
| `audit_logs` | actor, action, target, timestamp, reason, immutable event payload with sensitive values excluded. |

## Relationships

- Category N:M procedures through `procedure_categories`; procedure versions 1:N steps, claims, and requirements.
- Source 1:N source versions and source claims; claim N:1 procedure version.
- Experience belongs to a procedure/category and optional coarse location; it is never a source claim. Its author may publish under a display name or appear anonymous publicly while retaining abuse-prevention controls internally.
- Responses, helpful reactions, and comments are separate entities; none automatically changes official guidance or experience moderation state.
- A partner offer may target an eligible discovery category or area, but it cannot change procedure/source content, community relevance, or moderation priority.
- Checklist belongs to user or temporary session and one procedure version; item completion refers to stable step identifiers.
- Message citations point to source claims/chunks or community experiences with explicit evidence type.
- Reports and moderation actions target experiences, sources, or answers; all state changes are auditable.

## Integrity rules

- Published official claims must have an active source, captured location, reviewer, and verification date.
- Community experience status is `pending`, `published`, `needs_review`, `rejected`, or `removed`; no transition automatically changes official procedure data.
- Source/procedure versions are immutable after publication; corrections create a new version and preserve history.
- Coarse location by default; do not publish personal home address or exact branch details unless institutionally relevant and verified.
- PII should not appear in public narrative; moderation redaction stores minimal audit metadata.
- User circumstance snapshots store only fields needed to reproduce checklist conditions and expire under retention policy.
- A comment has at most a small configured reply depth; it must target one experience and may optionally reference a step on that experience's procedure.
- Only moderated/published experiences and comments appear publicly. Editing/deleting published content creates a moderation/audit event rather than silently erasing safety history.
- Paid offers have explicit disclosure and active/expiry status. Sponsorship never feeds the experience, reaction, or official-source ranking queries.
- No attachment objects exist in the first schema. Add upload tables only after privacy, malware, retention, and moderation controls are approved.

## Search/indexing

Index bilingual normalized labels, source titles, procedure steps, and published sanitized experiences with language-aware full-text configuration where available. Add indexes for procedure/category lookups; experience status, procedure, coarse area, event date, and created date; comment pagination by experience and parent; reports by status/time; and active partner offers by category/area/validity. Keep official, community, and paid-offer result sets partitioned at query time. Add embeddings only after dialect-specific retrieval evaluation.
