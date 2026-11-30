# Risks and assumptions

**Prepared:** 22 November 2026 · Legal notes are issue spotting, not legal advice.

## Product and adoption

- **Cold start:** no reports means limited community value. Mitigate with small, clearly sourced workflow and curated volunteer/partner interviews; never manufacture examples.
- **Trust deficit:** users may confuse the product with government or treat generated text as legal advice. Use persistent provenance, naming/disclaimer, external official handoff, comprehension tests.
- **Fragmented demand:** one category may be too narrow; validate interviews and concierge usage before wider build.
- **Language quality:** legal terms and dialect vary; require human Arabic review and allow user corrections.
- **Source maintenance:** official pages can change or be inaccessible. Assign owners, hash/check cadence, alert on change, fail closed when stale.
- **Community abuse:** spam, doxxing, defamatory allegations, retaliation, fabricated reports. Minimize identifiable detail, pre-moderate early beta, report/takedown and appeal process.
- **Unintended advice:** a checklist can be interpreted as legal direction. Carefully scope to process navigation and have counsel review wording and edge cases.
- **Profile over-collection:** citizenship/residency and city can be sensitive or unnecessary. Keep profile optional, ask only when a verified route depends on it, and keep anonymous reading open.
- **Conflicting experiences:** different offices, dates, nationalities, or circumstances can produce different outcomes. Show context and differences instead of turning majority votes into requirements.
- **Community interaction abuse:** comments, confirmations, and disagreement can invite spam, pile-ons, harassment, or doxxing. Use rate limits, report/hold states, bounded reply depth, and moderation before public launch.
- **Community publication:** an “anonymous” public name cannot mean an unmoderated or untraceable system. Keep internal abuse prevention private, retention-limited, and reviewed by counsel.
- **Sponsored-content trust:** paid local offers could be confused with firsthand recommendations or official requirements. Use a separate surface, persistent paid label, plain referral disclosure, and no influence on community or official-source ranking.
- **Partner quality/conflict:** merchants may make unverified claims, expire an offer, or attempt to suppress criticism. Require editorial review, expiry, reporting, clear terms, and removal controls before sale.
- **Cold-start monetization:** public directory prices do not prove a merchant will pay Meshwarmate. Validate partner demand, pricing, and user trust in one local pilot before billing.

## Legal/privacy review required

- Egypt's Personal Data Protection Law No. 151/2020 and its executive regulations: determine applicability, lawful basis/consent, controller/processor obligations, data-subject rights, security, breach procedures, retention, and any licensing/permit requirements. ILO NATLEX hosts an unofficial English translation; consult the Arabic Official Gazette and Egyptian counsel: [ILO NATLEX record](https://www.ilo.org/dyn/natlex/natlex4.detail?p_classification=01&p_count=7&p_isn=111246&p_lang=en).
- Cross-border processing and model/provider terms: assess transfer rules, hosting location, subprocessors, retention/training use, and contracts before sending prompts.
- User-generated content: terms, moderation standards, notice/takedown, defamation/privacy and records retention.
- AI/administrative guidance: Egyptian National Guidelines for Trustworthy and Responsible AI were published by MCIT in March 2026; review current applicability and future regulatory developments. [MCIT publication](https://mcit.gov.eg/en/Publication/Publication_Summary/17629).
- Claims about consumer rights, legal status, government affiliation, advertising, and paid recommendations require counsel review. Do not claim legal compliance until assessed.
- Paid placements, referral fees, merchant contracts, refunds, taxes, and disclosures require Egyptian legal/accounting review before fees are collected.

## Technical/operational

- Prompt injection in retrieved text; mitigate with untrusted-data separation, tool allowlists, no arbitrary browsing, output validation.
- Retrieval may return plausible but inapplicable source; filter by status/procedure and test adverse cases.
- Arabic search/embedding quality may be uneven; benchmark colloquial and MSA data before vector investment.
- LLM costs/latency may grow; cap context, cache safe public retrieval, use smaller models where evaluation permits, rate-limit.
- Single founder bottleneck for source review and moderation; constrain scope and establish backup reviewer before public launch.
- Vendor outage/data-location limitations; adapter abstraction and portable Postgres exports reduce lock-in but don't remove compliance review.
- Auth, Postgres, notifications, AI provider, and payment provider are unconfigured; local demo actions must not be described as cross-user or production-persistent.
- Exact official data can change soon after publication. Store source date/scope and fail closed if re-review dates lapse.

## Assumptions to validate

Users want one task-first place to combine practical procedures with people's experiences; people understand the difference between official guidance and community reporting; contributors will share without documents; local businesses will pay for clearly labeled offers without reducing trust; sources and partners can be maintained within founder capacity. None are confirmed by user research.
