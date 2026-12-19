# MVP scope recommendation

**Decision state:** Core direction and first revenue test confirmed by founder; pilot category and implementation boundaries are set out below.

## Product direction and first vertical slice

Meshwarmate is a **task-first, community-powered, AI-assisted companion** for people who need to navigate procedures, services, errands, and everyday life in Egypt. Its three connected experiences are Get Help, Share Your Experience, and Learn From Others. It should feel warm and people-based, not like a government portal or a generic chatbot.

The smallest credible source-backed vertical slice is narrowly scoped to **an Egyptian citizen seeking the newly announced remote “general power of attorney for cases” service through Egypt Digital**. The current official source (MCIT, 7 November 2026) covers citizens, the Egypt Digital portal, Digital Identity, fee payment, electronic signing, and delivery; it does not establish every fee, eligibility edge case, or other power-of-attorney type. The app must ask what kind of power of attorney the user needs and whether the citizen-only guide applies, then abstain or hand off when it does not. It must never invent a Maadi office address or fee. [MCIT announcement](https://mcit.gov.eg/ar/Media_Center/Latest_News/News/121620)

The pilot is not a commitment to cover every listed category at launch. The platform's category model should be extensible while verified content and community moderation remain deliberately small.

## Category model

- Administrative procedures, government services, private services, everyday errands, disputes/complaints, and general guidance.
- User-facing topics include government services, legal paperwork, housing, healthcare administration, education, work, business, relocation, and everyday life.
- A procedure may appear in multiple categories. A category should be addable through data, not new application code.
- Use coarse area tags and approximate dates by default; do not collect a home address for a public experience.
## Must have

- Natural-language intake and minimal clarifying questions.
- Task-first Get Help path with verified source, structured procedure, requirements, steps, source dates, uncertainty and safe handoff.
- Separate evidence lanes for official requirements, community-reported experiences and AI interpretation.
- Optional user profile type (citizen, resident, visitor/future mover); no mandatory onboarding before browsing.
- Journey checklist with completion state; persist only after an explicit consent/auth boundary is implemented.
- Structured experience contribution with a user-reviewed draft, display-name or public-anonymous choice, and moderation before publication.
- Community helpful, “I experienced this too,” “My experience was different,” comments, and report/outdated controls; no interaction count is proof of official truth.
- Moderation queue, permissions, redaction, audit trail, source management and dated coverage indicators.
- First monetization surface: separate, clearly labeled paid local offers/profiles; core guidance and community content stay free.
- Bilingual RTL/LTR shell and analytics for journey completion and source quality.

## Defer

Native apps; general open-ended AI without retrieval controls; personal document/photo uploads until specific privacy controls and review exist; account or cross-device persistence until auth/retention is chosen; public reputation scores; direct messages; user-to-user booking/checkout; official submissions; exact-address publication; paid influence on community ranking or moderation; collection/sale of user-level data.

## Success measures for a closed beta

- At least 70% of moderated pilot users can identify their next step and distinguish personal experience from sourced reference material in a short comprehension check (target, validate sample size).
- At least 60% of eligible sessions reach a useful next step or relevant community experience.
- 100% of sampled factual guidance claims have valid citations or explicit uncertainty; zero fabricated links in evaluation set.
- Median source review age visible; all active critical sources have named owner and scheduled recheck.
- Moderation queue age, report rate, redaction rate, and harmful-content escape rate tracked.
- Arabic and English task completion and error rates reported separately.

These are proposed targets, not evidence of current demand. Run interviews and a concierge prototype before building a full community system.

## Validation assumptions

1. People want a friendly bilingual place to find local everyday-life know-how beyond their immediate social circle.
2. Community contributors will share useful experiences when privacy protections and context are clear.
3. Dated, location-aware experiences are more helpful than isolated comments.
4. A neighborhood-life pilot can provide value without becoming a services marketplace or making legal/medical decisions.
5. Bilingual quality can be maintained by human review, not machine translation alone.

## Market and alternatives snapshot (targeted desk research, 22 Nov 2026; not market sizing)

- **Direct AI overlap:** egypto describes an Egypt-focused assistant for Egyptians and visitors, daily tasks, travel, and culturally relevant recommendations. [Google Play listing](https://play.google.com/store/apps/details?id=com.anas.egypto_ai).
- **Adjacent AI overlap:** Yango Play launched Yasmina in Egypt as an Egyptian-dialect assistant for everyday questions and tasks. [Launch announcement](https://www.zawya.com/en/press-release/companies-news/yango-play-launches-yasmina-in-egypt-the-arab-ai-assistant-2406528). Karnak Chat supports Egyptian colloquial Arabic and MSA and describes its answers as based on verified information. [AIC announcement](https://www.aic.gov.eg/news/43/).

- **Direct overlap for the old wedge:** The CPA's own mobile app says it provides consumer information/advice, explains rights and complaint mechanisms, accepts complaints, and supports follow-up. That makes consumer-complaint preparation a poor differentiating wedge. [CPA app listing](https://play.google.com/store/apps/details?id=cpa.idsc.gov.eg). Its website also explains complaint channels and filing. [CPA instructions](https://cpa.gov.eg/en-us/Complaints/How-to-submit-a-complaint) · [CPA complaint form](https://cpa.gov.eg/en-us/Complaints/Complaint-Filing).
- **Adjacent official alternatives:** Government complaint channels and agency-specific routes handle reports/requests for government services. They are not the same as a consumer-vendor dispute. [Ahram Online overview of the Unified Government Complaints System](https://english.ahram.org.eg/NewsContent/1/2/571908/Egypt/Society/Egypt-moves-citizen-complaints-beyond-hotlines-wit.aspx). Route users to the correct official endpoint rather than framing these systems as competitors to replace.
- **People-powered alternatives:** [Expat.com's Egypt guide](https://www.expat.com/en/guide/africa/egypt/) and [Egypt forum](https://www.expat.com/en/forum/africa/egypt/) provide relocation/living content and peer discussion; Reddit and closed social groups also carry informal advice. These are meaningful substitutes. Public pages show existence, not adoption/share. Do not scrape private groups.
- **Differentiation hypothesis:** Generic Egypt-life chat is already occupied. A friendly bilingual experience centered on dated, location-aware firsthand accounts, with practical synthesis and references kept clearly separate, may stand apart. The reviewed public pages do not establish whether anyone else offers this full combination. This is a positioning hypothesis, not a uniqueness claim; validate with interviews and a broader competitor review.
- **Research limits:** Targeted public-web scan, not exhaustive market census. It did not assess product quality, usage, private groups, or every local app. Absence of a feature from a product listing is not proof that the product lacks it.
- **Acquisition hypotheses:** Searchable, reviewed bilingual procedure pages; community/NGO/consumer-association referrals; university and newcomer groups; shareable checklists. Avoid paid targeting around sensitive disputes and avoid claiming official partnership without one.
- **Monetization direction (founder-selected):** Keep core guidance and community stories free. First test is business-paid local offers/profiles on a distinct discovery surface, using a fixed fee or disclosed qualified-referral fee; payment never changes story relevance, order, official-source review, or moderation. Journey Packs and Meshwarmate for Business subscriptions may be later experiments, not initial launch requirements. No personal-data sale or paywall on core guidance. Evidence and validation plan: [monetization research](MONETIZATION_RESEARCH.md).
- **Adoption risks:** Low trust, low awareness, users preferring personal contacts, weak source maintenance, and the fact that the official endpoint may require personal data. Research this with a concierge pilot before investing in broad content.

## Alternatives considered

- **Broad life navigator now:** matches vision but multiplies source verification, legal exposure, moderation load, and failure modes before trust exists.
- **Community-first forum:** cheaper technically, but reproduces fragmented anecdotal search and lacks authoritative context.
- **Single high-risk legal/immigration workflow:** potentially high value, but requires specialist review and a stronger operational/legal model.

Recommended: build one end-to-end, narrowly sourced task flow and its community contribution path first; then expand to categories with verified sources and demonstrated moderation capacity. Monetization should begin with clearly disclosed local partner offers, not user-paid access to essential help.


