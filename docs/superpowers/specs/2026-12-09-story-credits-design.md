# Story credits: free AI questions for published stories

Date: 2026-12-09. Status: waiting for approval. Decisions below were made with the owner in conversation; items marked "my call" were not.

## Intent

Ma'aya's free AI allowance is one question a day (`AI_FREE_PER_DAY`). People who share what actually happened to them make the app better for everyone, so a person whose story a moderator publishes gets extra free AI questions as thanks.

## Goals

- A story that a moderator moves to `published` pays its author a fixed number of banked AI questions, once.
- Banked questions are used after the free daily question runs out and before the answer is refused.
- The account screen shows the balance.
- Nothing fake or unreviewed can earn anything.
- The privacy promise stays: the app never stores what people ask or what the agent answers.

## Non-goals

- Rewarding check-ins, ratings, added places, reports or signing in. Check-ins are not moderated and can be faked, so they earn nothing.
- Days of Ma'aya Plus as a reward (rejected: it gives away the paid product, and ten stories would equal a 250 EGP month).
- A points currency, a redeem screen or a points history screen. If a second way to earn ever exists, a points layer can be added over this then.
- Selling credits, transferring credits between accounts or showing a public leaderboard.

## Anti-goals

- No path where a person gets a reward by writing something false or empty. A person, not code, decides what counts.
- No new personal data stored. The reward record holds no story text and no question text.
- Credit must not be a reason to write a story that gives away personal details. The existing redaction and `contains_personal_details` checks stay unchanged and come first.

## Approaches considered

- **A. Banked AI questions (chosen).** Each published story adds credits. Bounded cost, fits the free-question model, no change to Plus.
- **B. Plus days.** Least code, but unlimited AI for days makes stories a cheap substitute for the paid pass. Rejected.
- **C. Points ledger with redemption.** Matches the words "points system" best, but needs a redeem flow and rounding rules for one earning action. Rejected for now.

## Rules (starting numbers agreed with the owner)

- 10 banked questions per published story.
- The balance never goes above 50. A reward that would go over is cut down to fit, and a story that adds nothing does not use up a weekly slot.
- At most 2 rewarded stories per account per 7 days, counted from the reward ledger (so deleting and reposting a story does not reset it).
- Each story pays at most once, even if its status changes again later.
- A moderator's own stories earn nothing (my call: they approve their own content otherwise).
- A banned account loses its unspent credit, and stories published while banned are not possible because banned accounts cannot write.
- Plus holders keep earning credit but it is not spent while Plus lasts (my call: simplest, and it is still there when Plus ends).
- The numbers live in a one-row table `reward_settings`, edited in the Supabase SQL editor. No code change or migration is needed to change them. The app copy does not quote the numbers, so it cannot go stale (my call). Changed 14 Dec 2026 with the owner's yes: the share screen says a story earns up to 10, so raising `per_story` means changing that line too.

## How it works

### Database (one migration, `20261210000000_story_credits.sql`)

- `reward_settings`: one row, `per_story`, `balance_cap`, `per_week`. Nobody can read or write it from the app.
- `ai_credits`: `account_id` primary key, `balance` integer not null check `>= 0`. Cascade delete with the account. No policies, no grants.
- `story_rewards`: `story_id` primary key (no foreign key, so the record outlives a deleted story), `account_id` cascade, `credits` granted (may be 0), `granted_at`. It holds no text from the story.
- An `after update of status` trigger on `stories`: when the status changes to `published`, the author is neither a moderator nor banned, and `story_rewards` has no row for the story, it writes the ledger row and adds the credits. It runs as the table owner, and the grant is computed from `reward_settings`, the weekly count and the cap in one transaction.
- `use_ai_question(p_free)` changes: after the Plus check and the free-question step, if the free question is used up it tries to spend one credit and returns `credit`. Otherwise it returns `limit` as before. When `p_free` is below 1 it goes straight to the credit step.
- `my_ai_credits()`: returns the signed-in person's balance. Executable by `authenticated` only.
- A trigger on `banned_accounts` insert deletes that account's `ai_credits` row.

### Server (`src/lib/plus/`)

- `ModelAccess` gets a fourth value, `credit`. `createModelAccess`, `modelAccessFromEnv` and the type in `src/lib/agent/handler.ts` accept it. The handler already refuses only on `limit`, so a credit passes through unchanged.
- Signed-out callers cannot hold credit. Their path is untouched.

### App

- `PlusApi` gets `aiCredits(): Promise<Result<number>>`, implemented over `my_ai_credits`.
- The account screen shows "Extra AI questions from your stories: N", with a line on how to earn more. It is hidden while loading or failed, and nothing changes when N is 0 except the earn-more line (my call: keep the invitation visible).
- The share-a-story form gets one short line saying that if a moderator publishes the story, the author gets extra free AI questions. It says nothing that suggests a guarantee.
- All wording is in English and Egyptian Arabic. It never says "verified".

### Legal text (`src/lib/legal/content.ts`)

- Privacy: we keep a count of extra questions earned and a record that a story paid out (which story and when, without its text). The balance is deleted with the account. A banned account's unspent credit is removed.
- Terms: a published story earns extra free AI questions, moderators decide what is published, credit has no cash value, cannot be moved or sold, and may be changed or removed for abuse. The existing Plus section keeps saying nothing that keeps you safe is behind Plus.
- `legal.test.ts` is the guard that text and code do not drift. It is extended.

### Tests first

- `src/lib/plus/plus.test.ts`: `credit` flows through `createModelAccess` and the handler.
- A database test file that follows `src/lib/backend/rules.test.ts` for the SQL rules (grant once, weekly cap, balance cap, moderator and banned exclusions, spend order). This is checked against the migration text if the repo has no live database in tests; I will check what `rules.test.ts` does and follow it.
- `src/lib/backend/plus` mapping test for `aiCredits`.
- Component tests for the account line and the share-form line in both languages.

## Constraints

- Migrations are run by the owner in the Supabase SQL editor. The migration must be safe to run once and must not touch existing data.
- Other sessions edit `src/lib/partners`, `docs/PARTNERS.md` and `src/components/partner-card*`. I touch none of those and stage files by name.
- Nothing is committed, pushed or deployed without the owner saying so.

## Known gaps, accepted

- A story that is published and later hidden by reports or by a moderator keeps its reward. Only banning removes credit. A weekly cap of 2 bounds the loss to 20 questions a week per account.
- Many real accounts could still each earn the cap by writing real-looking stories. A moderator reads each one first, and the weekly cap and balance cap bound the cost per account.
- A credit is spent even if the answer model then fails, the same as the free question today.

## Left to the builder

- Exact column and function names where this doc does not fix them.
- The Arabic and English sentences, within the wording rules above.
- Where on the account screen the line sits, matching `DESIGN.md` (flat, no new colours).
