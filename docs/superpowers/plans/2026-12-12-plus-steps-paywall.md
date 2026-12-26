# Plus Steps Paywall (Website First) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the website, people without Plus get the first step of each service; members get everything. Phone apps do not change.

**Architecture:** The website's screens import the catalog through `app-catalog`, which the build swaps for a generated preview when `STEPS_NEED_PLUS=1`. Members fetch one full service at a time from `/api/steps`. `/api/agent` answers locked callers from the preview without calling the answering model.

**Tech Stack:** Next.js 16.4 (read `node_modules/next/dist/docs/` before config or route code, see `AGENTS.md`), React 19, Vitest 5, Supabase (PGlite in tests), Vercel.

**Spec:** `docs/superpowers/specs/2026-12-12-plus-steps-paywall-design.md`

## Global Constraints

- Free in full: `help-numbers`, `domestic-violence-help`, `harassment-help`.
- Everything else, all 88 services: title, audiences, questions, checked date, first step and step count are free. Later steps, fees, `notEstablished` and source `scope` lines are not.
- Switch: `STEPS_NEED_PLUS=1`. Unset: behaviour and all existing tests unchanged.
- The native build (`MAAYA_NATIVE_BUILD=1`) always carries the full catalog.
- Stale sources show no steps to anyone.
- Prices unchanged: `PASSES` in `src/lib/plus/passes.ts`.
- App wording never says "verified", "official" or "approved". No links to sources. No em dashes. Every string in English and Egyptian Arabic.
- Before each commit: `npx tsc --noEmit` and the task's tests. Before release: `npx vitest run --exclude ".claude/**" --exclude "node_modules/**"` (one known unrelated `scrollIntoView` error from `home-screen.tsx`).
- Stage files by name. Other sessions share the repository: run the `check-active-sessions` skill before commit and deploy.
- Start: `git fetch && git rebase origin/feat/store-build`.

## Decisions this plan adds to the spec

- Search keeps its quality through `searchFeatures`: the stemmed words and ideas of all steps, sorted, not the sentences. Without it 8 of 175 test questions changed their top result.
- Reported costs for locked steps are hidden on screen only. They are people's reports from a public database call, not checked text.
- The free-question lines in `agent-copy.ts` (`freeLimitOut`, `freeLimitIn`, `freeLimitSteps`) stay: with the lock on, the website never reaches them, and they remain true in the phone apps. `keepGoing` is hidden on the locked website.

## Review Focus

- A locked service that has fees must say they come with Plus, never "we have no fees". (Task 4)
- A member whose steps fail to load sees "Try again", never a sales message. (Tasks 3, 4, 5)
- A harassment or violence question from a non-member gets every step and no sales message. (Task 5)
- Sharing a locked service must not send numbered blank lines. (Task 4)
- Signing out or switching account on the same browser drops the fetched full steps. (Task 3)

---

### Task 1: Preview catalog and search parity

**Files:**
- Create: `src/lib/procedures/preview.ts`, `src/lib/procedures/preview.test.ts`, `src/lib/procedures/preview-catalog.generated.json` (written by the test), `src/lib/procedures/app-catalog.ts`, `src/lib/procedures/app-catalog.preview.ts`
- Modify: `src/lib/procedures/types.ts`, `src/lib/search/search.ts` (`indexFor`)

**Interfaces:**
- Produces:
  - `Step.locked?: true`; `Procedure.locked?: true`; `Procedure.searchFeatures?: { en: string[]; ar: string[] }`
  - `FREE_SERVICE_IDS: readonly string[]`
  - `previewProcedure(procedure: Procedure): Procedure` (same object for a free id)
  - `app-catalog.ts` and `app-catalog.preview.ts` both export `catalog: Procedure[]`, `findProcedure(id: string): Procedure | null`, `STEPS_LOCKED: boolean`

- [ ] **Step 1: Write the failing tests** (`preview.test.ts`)

```ts
const preview = catalog.map(previewProcedure);

it('keeps every service and step id, and the text of the first step only', () => {
  for (const [index, full] of catalog.entries()) {
    const open = preview[index];
    expect(open.steps.map(s => s.id)).toEqual(full.steps.map(s => s.id));
    if (FREE_SERVICE_IDS.includes(full.id)) { expect(open).toBe(full); continue; }
    expect(open.locked).toBe(true);
    expect(open.steps[0]).toEqual(full.steps[0]);
    for (const step of open.steps.slice(1)) expect(step).toMatchObject({ locked: true, text: { en: '', ar: '' } });
    expect(open.fees).toEqual([]);
    expect(open.notEstablished).toEqual([]);
    for (const source of open.sources) expect(source.scope).toEqual({ en: '', ar: '' });
  }
});

it('finds the same services, in the same order, as the full catalog', () => {
  // queries: every title and keyword in both languages, and every ready question in copy.en/ar.starts
  for (const { query, language } of queries)
    expect(matchProcedures(preview, query, language).map(p => p.id)).toEqual(matchProcedures(catalog, query, language).map(p => p.id));
});

it('matches the committed preview file', async () => {
  await expect(JSON.stringify(preview, null, 1)).toMatchFileSnapshot('./preview-catalog.generated.json');
});
```

- [ ] **Step 2:** Run `npx vitest run src/lib/procedures/preview.test.ts`. Expected: FAIL, cannot resolve `./preview`.
- [ ] **Step 3: Implement.** `searchFeatures[lang]` is `[...features(steps.map(s => s.text[lang]).join(' . '), lang)].sort()`. In `indexFor`, when `procedure.searchFeatures` exists, add those features at `WEIGHT.steps` instead of reading step text. `app-catalog.ts` re-exports `./catalog` with `STEPS_LOCKED = false`; `app-catalog.preview.ts` exports the generated JSON with `STEPS_LOCKED = true`.
- [ ] **Step 4:** Run the same command, then `npx vitest run src/lib/search src/lib/agent`. Expected: PASS, and the JSON file is written. A later catalog change makes the snapshot test fail; refresh with `-u`.
- [ ] **Step 5: Commit** `feat: preview copy of the catalog`

---

### Task 2: Build switch, and screens read through `app-catalog`

**Files:**
- Create: `src/lib/plus/lock.ts`, `src/lib/plus/lock.test.ts`, `src/lib/procedures/locked-build.test.ts`
- Modify: `next.config.ts`, `src/components/home-screen.tsx`, `src/components/agent-panel.tsx`, `src/lib/journey/storage.ts` (imports), `.env.example`

**Interfaces:**
- Consumes: Task 1.
- Produces: `stepsLocked(env?: Record<string, string | undefined>): boolean` (true only for `'1'`); `LOCK_FROM = '2026-12-20'` (ISO day, confirmed at release).

- [ ] **Step 1: Write the failing tests** (`lock.test.ts`). Import `next.config` fresh after `vi.stubEnv` for each case:

```ts
const ALIAS = '@/lib/procedures/app-catalog';
it('swaps the catalog only when the lock is on', async () => {
  expect((await load({ STEPS_NEED_PLUS: '1' })).turbopack?.resolveAlias?.[ALIAS]).toBe('./src/lib/procedures/app-catalog.preview.ts');
  expect((await load({})).turbopack?.resolveAlias?.[ALIAS]).toBeUndefined();
});
it('never swaps it in the phone app build', async () => {
  expect((await load({ STEPS_NEED_PLUS: '1', MAAYA_NATIVE_BUILD: '1' })).turbopack?.resolveAlias?.[ALIAS]).toBeUndefined();
});
```

- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3: Implement** `lock.ts` and the alias; change the three imports to `@/lib/procedures/app-catalog`. Server code keeps importing `./catalog`.
- [ ] **Step 4: Write `locked-build.test.ts`**, skipped unless `LOCKED_BUILD_DIR` or `LOCKED_SITE` is set.
  - Text to search: for every locked step and fee label, in both languages, the longest run of 30 or more characters without quotes, apostrophes or backslashes, leaving out runs that also occur in open text.
  - `LOCKED_BUILD_DIR`: read `.next/static/**/*.js` and `.next/server/app/**/*.{html,rsc}`.
  - `LOCKED_SITE`: fetch `/`, `/guides`, `/ar/guides`, every guide page in both languages, and every script they name.
  - Decode `\uXXXX` before searching.
  - Assert no locked run is found, **and** that the first step of `residence-apply` is found in both languages, so the check cannot pass by reading nothing.
- [ ] **Step 5: Prove it on a real build.** In a clean copy (a worktree's linked `node_modules` breaks Turbopack): `git archive HEAD` into a temporary folder, `npm ci`, `STEPS_NEED_PLUS=1 WEB_APP=1 npx next build`, then `LOCKED_BUILD_DIR=<folder> npx vitest run src/lib/procedures/locked-build.test.ts`. Expected: PASS. Repeat the build without the switch: the test must FAIL. If it passes, the check is not reading the bundle. Then `STEPS_NEED_PLUS=1 npm run build:native` and confirm a later step of `residence-apply` is in `out/`: the phone apps keep everything.
- [ ] **Step 6: Commit** `feat: build switch that keeps locked text out of the website`

---

### Task 3: Full steps for members

**Files:**
- Create: `src/lib/steps/handler.ts`, `src/lib/steps/handler.test.ts`, `src/app/api/steps/route.ts`, `src/lib/steps/client.ts`, `src/components/use-full-procedure.ts`, `src/components/use-full-procedure.test.tsx`
- Modify: `src/lib/plus/access.ts`

**Interfaces:**
- Produces:
  - `type PlusState = 'active' | 'none' | 'signed-out' | 'unknown'`
  - `plusCheckFromEnv(env?): (token: string) => Promise<PlusState>` (calls `plus_until` with the person's token; auth errors as in `modelAccessFromEnv` give `signed-out`, other errors `unknown`)
  - `handleStepsRequest(request: Request, deps: { allow(key: string): boolean | Promise<boolean>; plus(token: string): Promise<PlusState>; catalog?: Procedure[]; now?: () => Date }): Promise<Response>` for `GET /api/steps?id=`
  - `fetchFullProcedure(id: string, token: string, fetcher?: typeof fetch): Promise<{ ok: true; procedure: Procedure } | { ok: false; reason: 'no-plus' | 'stale' | 'failed' }>`
  - `useFullProcedure(procedure: Procedure | null, backend: Backend | null, signedIn: boolean): { procedure: Procedure | null; state: 'open' | 'loading' | 'full' | 'locked' | 'failed'; retry(): void }`

- [ ] **Step 1: Write the failing handler tests**

| Request | Plus state | Status and body |
|---|---|---|
| no `Authorization` | n/a | 401 `{ error: 'sign-in' }` |
| bearer token | `signed-out` | 401 |
| bearer token | `none` | 403 `{ error: 'no-plus' }` |
| bearer token | `unknown` | 503 `{ error: 'unavailable' }` |
| bearer token, `id=residence-apply` | `active` | 200 `{ procedure }` equal to the full one |
| unknown id | `active` | 404 |
| overdue source (`now` in 2030) | `active` | 409 `{ error: 'stale' }` |
| limiter refuses | any | 429 |

Every response carries `Cache-Control: no-store`; no error body contains step text.

- [ ] **Step 2: Write the failing hook tests:** an unlocked procedure is `open` with no fetch; signed out is `locked` with no fetch; 200 gives `full`; 401 and 403 give `locked`; 503 and a network error give `failed`, and `retry()` fetches again; after `signedIn` turns false the result is the preview again.
- [ ] **Step 3:** Run both files. Expected: FAIL.
- [ ] **Step 4: Implement.** Rate limit each caller with `rateLimiterFromEnv('steps', 60, null, '')`: no shared daily cap (changed after review). Staleness uses `evaluate` with all questions answered. The hook keeps fetched services in memory only and clears them when `signedIn` turns false.
- [ ] **Step 5:** Run both files. Expected: PASS.
- [ ] **Step 6: Commit** `feat: members fetch a full service`

---

### Task 4: Web screens show the lock

**Files:**
- Create: `src/components/lock-copy.ts`, `src/components/locked-steps.tsx`, `src/components/home-locked.test.tsx`
- Modify: `src/components/home-screen.tsx` (answer panel, journey, road), `src/components/people-panel.tsx`, `src/lib/native/share.ts`

**Interfaces:**
- Consumes: `useFullProcedure`, `Step.locked`, `Procedure.locked`.
- Produces: `<LockedSteps language count state signedIn onPlus onRetry />`, where `onPlus` opens the `account` view.

Exact copy:

| Key | English | Arabic |
|---|---|---|
| `locked` | The other {n} steps and the fees come with Plus: {month} a month. | باقي الخطوات ({n}) والرسوم مع Plus: {month} في الشهر. |
| `get` | Get Plus | اشترك في Plus |
| `signIn` | Sign in to get Plus | سجّل دخولك عشان تشترك |
| `failed` | Could not load your steps. Try again. | معرفناش نحمّل خطواتك. جرّب تاني. |
| `retry` | Try again | جرّب تاني |
| `loading` | Loading your steps… | بنحمّل خطواتك… |
| `lockedAnswer` | The other steps and the fees come with Plus: {month} a month. | باقي الخطوات والرسوم مع Plus: {month} في الشهر. |
| `unchecked` | Could not check your Plus. Try again. | معرفناش نتأكد من اشتراكك. جرّب تاني. |

`{month}` is `priceLabel('month', language)`.

- [ ] **Step 1: Write the failing tests** (mock `@/lib/procedures/app-catalog` with `app-catalog.preview`):
  - A locked answer lists one step, then "The other {n} steps and the fees come with Plus" and no `feeNone` text.
  - `help-numbers` lists every step and no lock message.
  - A member sees all steps and fees after the fetch.
  - A failed fetch shows "Could not load your steps. Try again." and no "Plus:" price.
  - A saved journey with two ticks keeps them; steps from the second on show as locked rows with no empty labels and no check-in form.
  - The community panel lists no people's costs for locked steps.
  - `procedureShareText` of a preview procedure contains exactly one numbered line and no line matching `/^\d+\. $/m`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** `home-screen.tsx` passes the hook's procedure to the answer panel, journey and `PeoplePanel`; locked steps (`step.locked`) are left out of lists and replaced by one `<LockedSteps>`. `procedureShareText` skips locked steps.
- [ ] **Step 4:** Run the new file and `src/components`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: website shows the first step and the Plus lock`

---

### Task 5: AI answers for locked callers

**Files:**
- Create: `supabase/migrations/20261214000000_spend_ai_credit.sql`, `src/lib/backend/spend-credit.test.ts`, `src/lib/agent/locked.test.ts`
- Modify: `src/lib/agent/handler.ts`, `src/lib/agent/answer.ts` (`reason` union), `src/lib/sources/knowledge.ts` (skip `step.locked`), `src/app/api/agent/route.ts`, `src/lib/plus/access.ts`, `src/components/agent-panel.tsx`, `src/components/agent-copy.ts`

**Interfaces:**
- Consumes: `previewProcedure`, `FREE_SERVICE_IDS`, `plusCheckFromEnv`, `stepsLocked`, `APP_ORIGINS` (`src/lib/http/cors.ts`).
- Produces:
  - SQL `public.spend_ai_credit() returns boolean` (authenticated only; takes one banked credit; false when none)
  - `spendCreditFromEnv(env?): (token: string) => Promise<boolean>`
  - `HandlerDeps.lock?: { plus(token: string): Promise<PlusState>; spendCredit(token: string): Promise<boolean> }`, set by the route only when `stepsLocked()`
  - `sources-only` reasons `'plus-needed'` and `'plus-unchecked'`

A caller is locked when `deps.lock` is set, the `Origin` header is not in `APP_ORIGINS`, and Plus is not `active`. For a locked caller:

1. Answer from `buildKnowledge(procedures.map(previewProcedure))`, keeping the router, with no agent and a `complete` that throws `ModelUnavailable`. Never call `deps.access`.
2. Anything but `sources-only` is returned as it is.
3. The first matched service is free: return it, `reason: 'no-model'`, so an emergency question never carries a sales message.
4. Plus state `unknown`: `reason: 'plus-unchecked'`.
5. Else if `spendCredit` succeeds: run the normal full path, without calling `deps.access`.
6. Else `reason: 'plus-needed'`.

- [ ] **Step 1: Write the failing tests** (`locked.test.ts`, fake `complete`, `agent`, `access` as spies):

| Caller | Expect |
|---|---|
| web, signed out, "how do I renew my residence permit" | `reason: 'plus-needed'`; passages hold only step 1; `complete`, `agent`, `access` not called |
| same, with `progress` marking every step done | no locked text anywhere in the body |
| web, `active` | unchanged answer path |
| `Origin: capacitor://localhost` and `https://localhost` | unchanged answer path |
| web, a harassment question | every step, `reason: 'no-model'` |
| web, `none`, `spendCredit` true | model called, `access` not called |
| web, `unknown` | `reason: 'plus-unchecked'`, `spendCredit` not called |
| `lock` unset | all existing handler tests pass |

- [ ] **Step 2: Write the failing database test** (copy the harness in `src/lib/backend/credits.test.ts`): balance 1 returns true then false; balance ends at 0; signed out raises.
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4: Implement.** Panel: `plus-needed` shows `lockCopy.lockedAnswer` and the Plus or sign-in button; `plus-unchecked` shows `lockCopy.unchecked`. Hide the `keepGoing` block when `STEPS_LOCKED` and not native.
- [ ] **Step 5:** Run `npx vitest run src/lib/agent src/lib/backend src/components`. Expected: PASS.
- [ ] **Step 6: Commit** `feat: AI answers follow the Plus lock`

---

### Task 6: Public guide pages show the preview

**Files:**
- Modify: `src/components/guide-page.tsx`, `src/components/guide-page.test.tsx`, `src/app/guides/guides-routes.test.tsx`

**Interfaces:**
- Consumes: `stepsLocked`, `previewProcedure`, `lockCopy`.

- [ ] **Step 1: Write the failing tests** with `vi.stubEnv('STEPS_NEED_PLUS', '1')`, in English and Arabic: `residence-apply` shows its first step, the lock sentence with the count, no "Fees" list and no `feeNone`, no "What we could not confirm"; the button links to `/?scan=guide&open=residence-apply`; `help-numbers` is unchanged; with the switch unset the existing tests pass.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement** in `GuidePage`: `const shown = stepsLocked() ? previewProcedure(procedure) : procedure;` and leave out fees and `notEstablished` when `shown.locked`. Button text: "Get all steps in Ma’aya" / "كل الخطوات في معايا".
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5: Commit** `feat: guide pages show the first step when locked`

---

### Task 7: Words and notice (deployed separately, at release step 3)

**Files:**
- Create: `src/components/lock-notice.tsx`, `src/components/lock-notice.test.tsx`
- Modify: `src/lib/legal/content.ts` (section `plus`), `src/components/plus-copy.ts`, `src/app/layout.tsx`, `src/lib/guides/search-meta.ts`, `src/lib/guides/search-meta-ar.ts`, `src/components/home-screen.tsx`

**Interfaces:**
- Produces: `<LockNotice language now? />`: renders on the web only, while the day is before `LOCK_FROM`.

Exact copy (dates follow `LOCK_FROM`):

- Terms, first paragraph of `plus`: "From 20 December 2026, on maayaapp.com the first step of each service is free, and the other steps, the fees and unlimited AI questions come with Plus. In the Android and iPhone apps all steps stay free for now, with free AI questions each day. Emergency numbers, violence at home and harassment help are free everywhere." / "من ٢٠ ديسمبر ٢٠٢٦، على maayaapp.com أول خطوة في كل خدمة مجانية، وباقي الخطوات والرسوم وأسئلة الذكاء الاصطناعي من غير حد مع Plus. في تطبيقات أندرويد وآيفون كل الخطوات مجانية حاليًا، ومعاها أسئلة ذكاء اصطناعي مجانية كل يوم. أرقام الطوارئ والمساعدة في العنف الأسري والتحرش مجانية في كل مكان."
- Terms, section `extra-questions`, added sentence: "From 20 December 2026, on maayaapp.com an extra question gives you one full answer." / "من ٢٠ ديسمبر ٢٠٢٦، على maayaapp.com السؤال الزيادة بيديك إجابة كاملة واحدة."
- `plusCopy.lead`: "Every step and fee on the website, and as many AI questions as you like." / "كل الخطوات والرسوم على الموقع، وأسئلة ذكاء اصطناعي من غير حد."
- `plusCopy.free`: "Emergency help is free everywhere. The steps in the phone apps are free for now." / "المساعدة في الطوارئ مجانية في كل مكان. والخطوات في تطبيقات الموبايل مجانية حاليًا."
- Notice: "From 20 December, the full steps on this website need Plus. Emergency help stays free." / "من ٢٠ ديسمبر، الخطوات كاملة على الموقع محتاجة Plus. المساعدة في الطوارئ هتفضل مجانية."
- `layout.tsx` description: drop the leading "Free " ("Guide for people new to Cairo: ...").

| Guide | Title | Description |
|---|---|---|
| `metro-tickets` en | Cairo metro tickets: how fares work | How a Cairo metro ticket is priced: by the number of stations you travel. |
| `metro-tickets` ar | تذاكر مترو القاهرة: السعر بيتحسب إزاي | سعر تذكرة المترو بيتحسب حسب عدد المحطات. |
| `metro-subscription` en | Cairo metro subscription card: how to get one | How to get a Cairo metro subscription: the papers and the offices. |
| `metro-subscription` ar | اشتراك مترو القاهرة: الأوراق وطريقة الاستخراج | طريقة استخراج اشتراك المترو: الورق والمكاتب. |
| `phone-registration` en | unchanged | Register a phone brought from abroad in Egypt. |
| `phone-registration` ar | unchanged | تسجيل موبايل جاي من برّه في الجمارك. |
| `foreigner-work-permit` en | unchanged | Work permit for foreign staff in Egypt: the steps and papers. |
| `foreigner-work-permit` ar | unchanged | خطوات وأوراق ترخيص العمل للأجانب. |

- [ ] **Step 1: Write the failing tests:** the notice shows on 2026-12-19, not on 2026-12-20, and never when `isNative()`; the terms `plus` section contains "From 20 December 2026"; no search entry for the four guides matches `/price|fee|أسعار|رسوم/i`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement** the component and the strings; put `<LockNotice>` on the web home view.
- [ ] **Step 4:** Run the full suite. Expected: PASS.
- [ ] **Step 5: Commit** `feat: say what Plus covers from 20 December`

---

## Release (each step needs the founder)

1. Deploy commit `c09288f` (everything except the new wording and notice) with `STEPS_NEED_PLUS` unset. Nothing visible changes. Method: `git archive` into a temporary folder with `.vercel`, then `npx vercel deploy --prod --scope maayaapp`.
2. The founder pays for one real pass on maayaapp.com with their own card and sees Plus start. If it does not, stop here.
3. Confirm the lock date. If it is not 20 December, change `LOCK_FROM` and the dated strings. Check whether the phone apps can be downloaded by the public; if not, the founder decides whether the terms may still point to them. Deploy the branch head. It must be live by 13 December for seven days of notice.
4. Seven days later: run the Task 5 migration in Supabase, add `STEPS_NEED_PLUS=1` to Vercel production, deploy.
5. Run `LOCKED_SITE=https://maayaapp.com npx vitest run src/lib/procedures/locked-build.test.ts`. Then, signed in as the founder with Plus, open one service and see every step; open `help-numbers` signed out and see every step.
6. To undo: remove `STEPS_NEED_PLUS` and deploy.
