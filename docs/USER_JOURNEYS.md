# Meshwarmate user journeys

These diagrams describe the target product. Integrations not present in the repository are marked as planned; the local prototype must not present them as live.

## Get Help → journey

```mermaid
flowchart TD
  A[Describe what you need] --> B[Classify internally: procedure, service, errand, dispute, or guidance]
  B --> C{Does context change eligibility or steps?}
  C -- Yes --> D[Ask only the needed question; allow not sure or skip]
  C -- No --> E[Retrieve reviewed procedure and sources]
  D --> E
  E --> F{Current in-scope source available?}
  F -- No --> G[Explain the gap; show a safe verification route]
  F -- Yes --> H[Show steps and requirements linked to source claims]
  H --> I[Show relevant moderated experiences separately]
  I --> J[Review next step and save an optional journey]
  J --> K[Mark progress; keep private notes private]
  K --> L[On completion, invite an explicit experience draft]
```

## Share Your Experience → moderation

```mermaid
flowchart TD
  A[Choose Share My Experience] --> B[Describe task, category, coarse area, date, steps, outcome, tips]
  B --> C[Privacy and sensitive-detail scan]
  C --> D[Preview and edit the proposed structured report]
  D --> E{Contributor explicitly approves?}
  E -- No --> F[Keep as editable draft or discard]
  E -- Yes --> G[Submit to pending moderation]
  G --> H{Moderator review}
  H -- Publish --> I[Publish with community label and context]
  H -- Hold / redact --> J[Request correction or review again]
  H -- Reject / remove --> K[Record reason and safe appeal path]
  I --> L[Allow edit/delete request under policy]
```

## Learn From Others → interact

```mermaid
flowchart TD
  A[Browse by topic, broad area, and date] --> B[Open a community-reported experience]
  B --> C[Read story, outcome, tips, source context, last update]
  C --> D{Choose an interaction}
  D --> E[Helpful]
  D --> F[I experienced this too]
  D --> G[My experience was different]
  D --> H[Comment or bounded reply]
  D --> I[Report / outdated]
  E --> J[Show as community feedback only]
  F --> K[Separate contextual contribution; moderation applies]
  G --> K
  H --> L[Rate-limit, redact, moderate, and paginate]
  I --> M[Create report for moderator triage]
  J --> N[Do not treat reactions as official truth]
```

## Local business offer → revenue test

```mermaid
flowchart LR
  A[Business submits an offer/profile] --> B[Review eligibility, terms, location, expiry, and claims]
  B --> C{Approved?}
  C -- No --> D[Return for correction or reject]
  C -- Yes --> E[Place in a separate Paid Partner discovery surface]
  E --> F[Disclose sponsorship or referral compensation]
  F --> G[Track minimal clicks/redemptions]
  G --> H[Payment must not change stories, guidance, source ranking, or moderation]
```
