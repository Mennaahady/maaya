# Story credits Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A story a moderator publishes pays its author 10 banked free AI questions, spent after the free daily question.

**Architecture:** A trigger on `stories` writes a ledger row and adds credit; `use_ai_question` spends credit after the free question and returns `credit`; the server type and the account screen learn about it.

**Tech Stack:** Supabase SQL (tested with PGlite in vitest), Next.js 16, React 19, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-09-story-credits-design.md`

## Global Constraints

- 10 credits per published story, balance cap 50, 2 rewarded stories per 7 days, read from the one-row `reward_settings` table.
- Pays once per story (`story_rewards.story_id` primary key, no foreign key). Moderators' own stories and banned accounts earn nothing. A ban deletes unspent credit.
- Nothing about what people ask is stored. The ledger holds no story text.
- No wording says "verified". The app copy and legal text do not quote the numbers. EN and Egyptian Arabic for every string.
- Do not touch `src/lib/partners`, `docs/PARTNERS.md`, `src/components/partner-card*`. Stage files by name. Do not commit, push or deploy.
- Use the Edit tool, not scripts with `\n` in heredocs.

## Review Focus

- A story set to `published`, back to `held`, then `published` again pays once.
- An author deletes a rewarded story and posts another: the weekly cap still counts the deleted one.
- Balance at 45 with a 10 reward adds 5; balance at 50 adds 0 and does not use a weekly slot.
- A person with Plus asks questions and credit is not spent.
- A signed-out caller and a person with no credit row get `limit` as before; `p_free` 0 still lets credit pay.

---

### Task 1: Migration and SQL rules

**Files:**
- Create: `supabase/migrations/20261210000000_story_credits.sql`
- Test: `src/lib/backend/credits.test.ts` (new; same PGlite harness as `rules.test.ts`)

**Interfaces:**
- Produces: tables `reward_settings`, `ai_credits`, `story_rewards`; function `public.my_ai_credits() returns integer` (executable by `authenticated`); `use_ai_question(integer)` now returns `'plus' | 'free' | 'credit' | 'limit'`.

- [ ] **Step 1: Write failing tests** in `credits.test.ts`, one `describe('Story credits')`, copying the harness (FAKE_SUPABASE, `newUser`, `as`, `rows`, `fails`, `makeModerator`) from `rules.test.ts`, with these tests: pays 10 on `held`→`published` and `my_ai_credits()` returns 10; paying once across `published`→`held`→`published`; pays nothing when status goes to `rejected`; second rewarded story in the week pays, third pays 0 credits; delete a rewarded story, post and publish another, weekly count still includes the deleted one; balance cap (set balance 45, reward adds 5; at 50 adds 0 and a later story in the same week still pays once balance drops); moderator author earns nothing; banned author earns nothing and banning deletes the balance; `use_ai_question(1)` returns `free`, then `credit` (balance drops by 1), then `limit` at 0; `use_ai_question(0)` spends credit; Plus returns `plus` and does not spend; credits cannot be read, written or granted by the app directly (`select * from ai_credits`, `story_rewards`, `reward_settings` as `authenticated` → `permission denied`); `my_ai_credits()` refuses `anon` and returns 0 for a person with no row; settings changed in `reward_settings` change the next reward.
- [ ] **Step 2: Run** `npx vitest run src/lib/backend/credits.test.ts --testTimeout=60000`. Expected: FAIL (tables/functions missing).
- [ ] **Step 3: Write the migration.** Tables as in the spec. `reward_settings (id boolean primary key default true check (id), per_story int, balance_cap int, per_week int)` seeded 10/50/2. Trigger function `grant_story_reward()` security definer, `after update of status on stories for each row when (new.status = 'published' and old.status is distinct from 'published')`. Weekly count is `story_rewards` rows for the author with `credits > 0` and `granted_at > now() - interval '7 days'`. Credit given is `least(per_story, balance_cap - balance)`, 0 if the weekly count is already at `per_week`; always insert the ledger row (even with 0) so the story never pays later. Change `use_ai_question` with `create or replace`: Plus check, then (if `p_free >= 1`) the existing upsert, then `update ai_credits set balance = balance - 1 where account_id = auth.uid() and balance > 0 returning` → `'credit'`, else `'limit'`. Add `my_ai_credits()`, and an `after insert on banned_accounts` trigger that deletes the credit row. `enable row level security` and `revoke all` on all three tables; revoke all on the new functions from `public, anon, authenticated`, then grant `my_ai_credits` to `authenticated`.
- [ ] **Step 4: Run** the same command. Expected: PASS. Also run `npx vitest run src/lib/backend/rules.test.ts --testTimeout=60000`; the existing Plus tests must still pass.

### Task 2: Server access knows `credit`

**Files:**
- Modify: `src/lib/plus/access.ts` (`ModelAccess` type, `account()` result check), `src/lib/agent/handler.ts:31` (the `access` return type)
- Test: `src/lib/plus/plus.test.ts`

**Interfaces:**
- Produces: `type ModelAccess = 'plus' | 'free' | 'credit' | 'limit'`.

- [ ] **Step 1: Write failing tests** in `plus.test.ts`: `createModelAccess` returns `credit` when `account` gives `credit`; the agent handler calls the model when `access` gives `credit` (follow the existing `limit` handler test).
- [ ] **Step 2: Run** `npx vitest run src/lib/plus/plus.test.ts --testTimeout=60000`. Expected: FAIL (type or unknown value falls back to `free` in `modelAccessFromEnv`; add a test through the RPC mock if one exists).
- [ ] **Step 3: Implement.** Add `credit` to the type, accept it in the RPC result check in `modelAccessFromEnv`, widen the handler's type. The handler already refuses only on `limit`.
- [ ] **Step 4: Run** the same command. Expected: PASS.

### Task 3: Backend call `aiCredits`

**Files:**
- Modify: `src/lib/backend/plus.ts` (`PlusApi.aiCredits(): Promise<Result<number>>`), `src/test/fake-backend.ts` (default `{ ok: true, value: 0 }`)
- Test: `src/lib/backend/backend.test.ts` (follow how `plusUntil` is tested; if untested, add a small test with a stub client)

- [ ] **Step 1: Write failing test:** `aiCredits()` returns the number from `rpc('my_ai_credits')`, returns `{ ok: false, reason: 'failed' }` on error or non-number.
- [ ] **Step 2: Run** `npx vitest run src/lib/backend --testTimeout=60000 -t aiCredits`. Expected: FAIL.
- [ ] **Step 3: Implement** in `createSupabasePlus`, same shape as `plusUntil`.
- [ ] **Step 4: Run** the same command. Expected: PASS.

### Task 4: Account screen and share-form wording

**Files:**
- Create: `src/components/credits-panel.tsx`, `src/components/credits-copy.ts`
- Modify: `src/components/account-panel.tsx` (render `<CreditsPanel>` above `PlusPanel`), `src/components/share-copy.ts` + `src/components/share-flow.tsx` (one line on the first step of the form, `sentToReview` unchanged)
- Test: `src/components/credits-panel.test.tsx`, `src/components/account-panel.test.tsx`, `src/components/share-closed.test.tsx` or a share-flow test

**Interfaces:**
- Consumes: `backend.aiCredits()`.
- Produces: `CreditsPanel({ language, backend })`, a `region` named "Extra AI questions" / "أسئلة ذكاء اصطناعي زيادة".

- [ ] **Step 1: Write failing tests:** the panel shows the balance from `aiCredits` and an earn-more line in EN and AR; shows only the earn-more line when 0; renders nothing visible but no error while loading or on failure; the account panel contains the region; the share form shows the one-line note in both languages and the note contains no number and no "verified".
- [ ] **Step 2: Run** `npx vitest run src/components/credits-panel.test.tsx src/components/account-panel.test.tsx --testTimeout=60000`. Expected: FAIL.
- [ ] **Step 3: Implement** the panel following `plus-panel.tsx` structure and classes (flat, no new colours, per `DESIGN.md`), the copy file following `plus-copy.ts`, and the share-form line.
- [ ] **Step 4: Run** the same command plus `npx vitest run src/components/a11y.test.tsx --testTimeout=60000`. Expected: PASS.

### Task 5: Privacy and terms text

**Files:**
- Modify: `src/lib/legal/content.ts` (privacy "what we keep" and AI-count paragraph at about line 79; terms Plus section at about line 174; delete-account list at about line 246)
- Test: `src/lib/legal/legal.test.ts`

- [ ] **Step 1: Write failing test:** the privacy text mentions the extra-question count and the record that a story paid (without its text), says unspent credit is deleted with the account and removed on a ban; the terms say moderators decide what is published, credit has no cash value, cannot be moved or sold and may be removed for abuse; none of it contains "verified"; both languages present (existing completeness tests must still pass).
- [ ] **Step 2: Run** `npx vitest run src/lib/legal --testTimeout=60000`. Expected: FAIL.
- [ ] **Step 3: Edit** the paragraphs with the Edit tool, no numbers quoted.
- [ ] **Step 4: Run** the same command. Expected: PASS.

### Task 6: Docs and full checks

**Files:**
- Modify: `docs/DATABASE_SCHEMA.md`, `docs/OPERATIONS.md` (the three tables, how to change `reward_settings`, the migration to run)

- [ ] **Step 1:** Add the entries.
- [ ] **Step 2: Run** `npx tsc --noEmit`, `npx eslint src`, then `npx vitest run src/lib/backend src/lib/plus src/lib/legal src/components/credits-panel.test.tsx src/components/account-panel.test.tsx src/components/a11y.test.tsx src/components/agent-panel.test.tsx --testTimeout=60000`. Expected: all pass.
