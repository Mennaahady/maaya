# Prioritized backlog

Priorities: **P0** for the first safe vertical slice; **P1** for a closed community beta; **P2** for monetization expansion and broader coverage. Pasted brief and visual mockup are requirements/reference, not evidence of current implementation or government facts.

## P0 — Branded task-first shell

- **Home:** show the exact bilingual “What do you need to get done today?” direction, four main actions, restrained category shortcuts, and an optional profile path; anonymous browsing remains open.
- **Brand:** use the provided Meshwarmate logo, purple/plum + sunset orange/coral + warm cream, bold readable type, mobile-first and correct RTL/LTR.
- **Empty/loading/error states:** no fabricated questions, users, partner offers, sources, or experiences; make disconnected/demo status obvious.

## P0 — Get Help vertical slice

- **Clarify and route:** classify procedure/service/errand/dispute/general internally; ask only what changes applicability.
- **First reviewed procedure:** Egyptian citizen → remote general power of attorney for cases on Egypt Digital. Ask POA type and whether the citizen-only scope applies; link the MCIT announcement and state missing fee/edge-case detail rather than guessing.
- **Answer:** show steps/requirements only when linked to reviewed claims; keep official source, community reports, and any AI summary visibly separate. No live model API until separately approved.
- **Journey:** save an editable checklist, mark steps complete, and keep private notes from public content. In the local demo, persistence limitations must be visible.

## P0 — Experience contribution and community trust

- **Share:** collect the task, category, coarse area/institution, approximate time, steps, requested documents, duration, unexpected requirements, outcome, and advice; do not collect document uploads in this slice.
- **Review:** let the user preview and approve their structured write-up; anonymous public display does not remove internal abuse controls. Hold the submission pending moderation.
- **Explore:** show dated/contextual stories only when real published data exists; otherwise show a useful empty state. Synthetic fixtures must be visibly labeled and development-only.
- **Interact:** Helpful, Experienced This Too, Different Experience, bounded comments/replies, and Report/Outdated, without suggesting reaction counts prove truth.

## P0 — Foundation

- Add conceptual models and migrations for users/profiles, categories, procedures/source claims, experiences/responses/comments/reactions, reports/moderation, journeys/checklists, and partner offers.
- Keep publishing, edit/delete, role checks, and partner offers behind authorization; record moderation/audit state; paginate list endpoints.
- Preserve a clean boundary between official claims, community experience, private notes, and paid partner content.
- Local database/auth/provider are unavailable today; first milestone can use reviewed fixtures and a schema migration, not claim a multi-user product is live.

## P1 — Closed beta

- Persist accounts, optional profiles, saved journeys, experience edits/deletions, comments, reactions, reports, and moderator actions in Postgres.
- Add role-protected moderation queue, PII redaction, abuse throttles, spam checks, audit logs, data export/deletion, notification preferences, and review cadence.
- Expand procedures only when claims are sourced, in-scope, bilingual-reviewed, and assigned an owner/recheck date.
- Evaluate any AI provider using fixed Arabic/English cases before paid API use or public exposure.

## P1 — First revenue test

- Validate local business demand, offer terms, pricing, referral attribution, and user trust in a manual one-neighborhood pilot.
- Add a distinct Paid Partner surface with disclosure, expiry, reporting, and metrics only after real offers are approved.
- Never make payment influence procedure answers, official source order, experience ranking, confirmations, or moderation.
- No checkout until payment, refunds, customer support, taxes, and legal/accounting review are complete.

## P2 — Later

- Journey Packs, Meshwarmate for Business subscriptions, and Meshwarmate Plus only after user/merchant demand is demonstrated.
- More categories/cities, notifications, additional search, pgvector, booking/commission workflows, or native apps only after research and operational readiness.

