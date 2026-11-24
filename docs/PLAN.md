# Mashya plan: validate first, then build

**Prepared:** 24 November 2026 · **Status:** Recommendation for founder review. The decisions in section 1 were delegated to the assistant by the founder ("you decide the best") and are not yet founder-reviewed in detail.

This plan sits on top of [ROADMAP.md](ROADMAP.md) and [MVP_SCOPE.md](MVP_SCOPE.md). It changes the order of work, not the product vision: validate demand and seed real content before building the heavy parts, and choose a wedge that can test Mashya's real advantage.

## 1. Decisions

| # | Question | Decision | Why |
|---|---|---|---|
| 1 | Wedge | **Settling in:** moving into a new home or neighbourhood in Greater Cairo (lease, utilities, internet, school or nursery, residency registration, local services). | It spans paperwork and local services, so one cohort tests both the free guide and the first revenue test (paid local offers). It matches the neighbourhood-life pilot already assumed in MVP_SCOPE. People in this situation are asking for help right now, which gives natural contributors. |
| 2 | Geography | **Cairo and Giza governorates** for procedure coverage. **Recruit contributors and merchants in two clusters first:** Maadi (Cairo) and Sheikh Zayed (Giza). | Many procedures are decided by governorate or branch, so both governorates must be covered. Two clusters keep recruiting and merchant visits manageable. Cluster choice is an assumption to confirm in the first interviews. |
| 3 | Interviews | **Founder runs the first 10. Decide on the other 20 after seeing how those go.** Script and tracker are in [research/](research/). | The first interviews teach the most and set the questions. Later ones can be delegated. |
| 4 | Lawyer | **None yet. Hire one in Phase 0** using [research/lawyer-brief.md](research/lawyer-brief.md). | Public launch, foreign AI providers and any use of real user data are blocked until the answers are in. |
| 5 | Moderator | **Founder alone for the first 100 stories.** Scope is limited to what one person can review (section 4). A backup reviewer is a launch condition. | One person can pre-moderate about 100 stories if comments are deferred and volume is capped. |

## 2. Strategy in one page

- **Positioning:** what actually happened to people like you, with dates and places, next to what the official source says, kept visibly separate.
- **Moat:** dated, located, first-hand accounts. A cited answer bot is not a moat. egypto, Yasmina and Karnak Chat already occupy that space (see MVP_SCOPE).
- **Business model order:** (1) paid local offers on a separate, labelled surface, using EGP 300 / 600 / 1,200 per month as interview anchors only; (2) employer and relocation-firm onboarding packs; (3) expat premium later. Core guidance and stories stay free.
- **Illustration, not a forecast:** 50 merchants at EGP 600 a month is EGP 30,000 a month. Cost side (hosting, model use, legal, moderation time) is not yet estimated and is part of Phase 0.

## 3. Phases, gates and kill criteria

Timing is for one founder and indicative.

### Phase 0: Validate (weeks 1–2)
- **Do:** 30 newcomer interviews (founder runs the first 10), 10 merchant interviews, find and brief a lawyer, rank the top 15 tasks, confirm the two clusters.
- **Founder time:** about 35 hours of interviews plus 10 hours of synthesis. Estimate only.
- **Gate:** at least 12 of 20 newcomers describe a recurring pain, at least 8 would share a story, at least 3 of 10 merchants would try a labelled listing.
- **Kill or change:** if the gate fails, change the wedge or segment before writing more product code.

### Phase 1: Seed and concierge (weeks 2–6)
- **Do:** write 15 procedures from official sources, each with publisher, scope, check date and owner. Collect about 100 first-hand stories by interview with written consent. Answer 50 users by hand over WhatsApp, then ask how it went.
- **Gate:** at least 60% of concierge users say the answer helped them act, and the stories are recent and specific enough to differ usefully by branch.
- **Engineering in parallel:** see section 6.

### Phase 2: Closed beta (weeks 6–12)
- **Do:** about 200 users from the two clusters and two newcomer groups. Pre-moderate everything.
- **Gate:** the MVP_SCOPE targets (70% comprehension, 60% useful next step, 100% of factual claims cited), plus at least 10% of users contributing and median moderation queue age under 48 hours.

### Phase 3: Money (weeks 12–20)
- **Do:** 10 merchants on manual contracts. 1–2 employer or relocation-firm pilots. No checkout.
- **Gate:** merchants renew, and users understand the "Paid partner" label in a comprehension check.

### Phase 4: Expand
New neighbourhood or category only when a source owner and a moderation owner exist.

## 4. Solo-moderator operating rules

- Cap: no more than 100 published stories before a second reviewer exists.
- Defer public comments in the closed beta. Comments are the largest moderation load. Keep reactions ("I experienced this too", "My experience was different") and the Report / Outdated control.
- Time budget: about 10 minutes per story, so about 17 hours for 100 stories.
- Service level: if the queue is older than 48 hours, pause new publishing, do not skip review.
- Redaction checklist (apply to every story): no individual officials or employees by name (use role, institution, branch); no ID, phone or plate numbers; no allegation of a crime or bribery stated as fact. Hold those stories for the lawyer's guidance instead of publishing.
- Every published story needs a month, an area, an institution and an outcome.
- Keep a short written moderation policy, linked from the Share flow.

## 5. Legal workstream

- Hire in Phase 0. Brief and questions are in [research/lawyer-brief.md](research/lawyer-brief.md).
- **Blocked until answered:** public launch, use of a foreign AI provider with real user text, storing stories beyond the private seed set, paid listings.
- **Until then:** collect the minimum data, no ID numbers, get written consent from interview participants, and keep raw notes in a private workspace. Ask the lawyer whether that is sufficient.
- This is issue spotting, not legal advice. Details are in [RISKS_AND_ASSUMPTIONS.md](RISKS_AND_ASSUMPTIONS.md).

## 6. Engineering track

1. Merge the web shell (branch `design/ahwa-app-shell`) so the product has the Ahwa interface.
2. Replace the remote power-of-attorney slice as the headline flow with 3–4 wedge procedures. Keep it as a demo of the source-bounded pattern.
3. Upgrade the Share flow to the full structured form (task, area, institution, month, steps, unexpected requirements, outcome, advice) with the user-approved preview.
4. Build the story feed and reactions on real seeded data only. Synthetic data stays labelled and development-only.
5. Run moderation from a spreadsheet and a minimal admin page. Do not build the full queue before stories flow.
6. After Phase 0 results: schema migration and login (magic link) once the lawyer has answered on hosting and retention.
7. Model provider adapter only after separate approval for API spend and data terms. The deterministic, abstaining fallback stays.
8. Freeze `apps/mobile_flutter` until web shows traction (D2).

## 7. Metrics

- **North star:** journeys completed with a cited next step, per week.
- **Also track:** time to first useful answer, contribution rate, share of stories from the last 6 months, moderation queue age, merchant interest and renewals, comprehension of the labels.

## 8. Next 10 days

1. Recruit the first 10 newcomers (see the screener in research/interview-scripts.md).
2. Run them. Fill the tracker.
3. Find a lawyer and send the brief.
4. Draft the written consent form and the moderation policy.
5. List the 15 candidate procedures and find each official source and owner.
6. Review the Phase 0 gate with the first 10 interviews before scheduling the rest.
