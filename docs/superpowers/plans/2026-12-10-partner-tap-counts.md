# Partner Tap Counts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Count taps on a partner card's Call button and logo link, per partner, button, place and Cairo month, with nothing about the person stored.

**Architecture:**
- The card fires a beacon to `POST /api/partner-tap` and never waits for it.
- A pure handler, `handlePartnerTap`, holds the rules: rate limit, listed partner, valid button and place. It always answers 204.
- The route wires that handler to the service-key Supabase client.
- A migration adds the `partner_taps` table and a counting function that only `service_role` may run.

**Tech Stack:** Next.js 16 route handlers, Supabase (Postgres), Vitest, PGlite for database tests, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-10-partner-tap-counts-design.md`

## Global Constraints

- **Nothing personal is stored.** No account id, device id, IP, question or time of day is saved. The caller's address is used only as the rate-limit key, which is already HMAC-hashed by `createSharedLimiter`.
- **A tap never waits on the count.** Links keep their normal `href`. No `preventDefault`, and nothing is awaited on click.
- **Fixed values:**
  - `button` is one of `call` or `website`.
  - `place` is one of `partners` or `answer`.
  - A partner id is `^[a-z0-9-]{1,40}$`.
  - The month is `date_trunc('month', now() at time zone 'Africa/Cairo')::date`.
- **Route answers:** the route always answers `204` with `Cache-Control: no-store`, plus CORS headers through `withCors`. `OPTIONS` uses `preflight`.
- **Rate limit:** `rateLimiterFromEnv('partner-tap', 20, 20000, 'PARTNER_TAP_DAILY_LIMIT')`.
- **Where the work happens:**
  - Work in a new worktree at `.claude/worktrees/partner-taps`, on branch `claude/partner-taps`, made from `origin/feat/store-build`.
  - Never touch the main checkout's uncommitted files.
  - Never commit `next-env.d.ts`.
- **Visible text:** no new visible text, and no sources or links in the app.

## Review Focus

1. **The store app's beacon is cross-origin** (`capacitor://localhost` to maayaapp.com). The body must go as a `text/plain` Blob so the browser sends it without a preflight, and the handler must parse JSON from `request.text()`. Covered by a test in Task 2 and a test in Task 3.
2. **Backend switched off** (no service key): the route answers 204, doesn't throw, and records nothing. Covered by a test in Task 2.
3. **A body that is garbage, empty or too large** (over 1 KB): the route answers 204 and records nothing. Covered by a test in Task 2.
4. **An id that passes the database's pattern but isn't listed** (`"egytranscript"` before it is published): nothing is recorded. Covered by a test in Task 2.
5. **Opening the logo in a new tab with a middle-click** counts too: the card listens to `auxclick` for button 1 as well as `click`. Covered by a test in Task 3.

---

### Task 1: Worktree, migration and database tests

**Files:**
- Create: `supabase/migrations/20261211000000_partner_taps.sql`
- Test: `src/lib/backend/partner-taps.test.ts` (new; same PGlite harness as `src/lib/backend/credits.test.ts`)

**Interfaces:**
- Produces: the table `public.partner_taps (partner_id text, button text, place text, month date, taps integer not null default 0, primary key (partner_id, button, place, month))`.
- Produces: the function `public.count_partner_tap(p_partner text, p_button text, p_place text) returns void`, which is `security definer` with `set search_path = public`.
  - It raises an exception on an invalid argument.
  - Execute is revoked from `public`, `anon` and `authenticated`, and granted to `service_role`.
- Produces: the view `public.partner_taps_by_month`, with the columns `(partner_id, month, calls, website, total)`.
  - Select is revoked from `anon` and `authenticated`.
  - It summarises across both places. The place-level rows stay in the table.

- [ ] **Step 1: Create the worktree and link node_modules**

```powershell
git -C C:\Personal\mashya fetch origin
git -C C:\Personal\mashya worktree add .claude/worktrees/partner-taps -b claude/partner-taps origin/feat/store-build
New-Item -ItemType Junction -Path "C:\Personal\mashya\.claude\worktrees\partner-taps\node_modules" -Target "C:\Personal\mashya\node_modules"
```

Then copy the spec and this plan into the worktree's `docs/superpowers/`.

- [ ] **Step 2: Write the failing tests in `partner-taps.test.ts`**

Copy `FAKE_SUPABASE` and the `beforeAll` migration loader from `credits.test.ts`, and run each call as the matching role (`set role service_role` or `anon`). Write these tests:
- `it('service_role counts a tap and adds to it on the next one')`
  - Call `count_partner_tap('ankhora','call','partners')` twice.
  - Expect one row with `taps = 2` and `month = date_trunc('month', now() at time zone 'Africa/Cairo')::date`.
- `it('keeps button and place apart')`
  - Count `website`/`partners` and `call`/`answer`.
  - Expect 3 distinct rows overall, including the first test's row, for `ankhora`.
- `it('refuses a bad button, place or partner id')`
  - Expect each to reject: `('ankhora','sms','partners')`, `('ankhora','call','home')`, `('Bad Id','call','partners')` and `('a'.repeat(41),'call','partners')`.
- `it('anon and authenticated can neither count nor read')`
  - As `anon` and as `authenticated`, the RPC rejects with a permission error.
  - `select * from partner_taps` rejects, or returns 0 rows.
  - `select * from partner_taps_by_month` rejects.
- `it('the monthly view sums calls and website opens across places')`
  - For `freshn`, count `call` twice and `website` once, across both places.
  - Expect `calls = 2, website = 1, total = 3`.

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npx vitest run src/lib/backend/partner-taps.test.ts`
Expected: FAIL. The function `count_partner_tap` does not exist.

- [ ] **Step 4: Write the migration**

- Enable row level security on the table, with no policies.
- Add check constraints that mirror the function's checks.
- The function upserts with `on conflict (...) do update set taps = partner_taps.taps + 1`.
- Head the file with a short comment block in the style of `20261201000000_init.sql`: why the table exists, and that it stores nothing about the person.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/lib/backend/partner-taps.test.ts src/lib/backend/rules.test.ts src/lib/backend/credits.test.ts`
Expected: PASS. The other two suites prove the new migration didn't break the earlier ones.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20261211000000_partner_taps.sql src/lib/backend/partner-taps.test.ts docs/superpowers/specs/2026-12-10-partner-tap-counts-design.md docs/superpowers/plans/2026-12-10-partner-tap-counts.md
git commit -m "feat: count partner card taps in the database, with nothing about the person"
```

### Task 2: The handler and the `/api/partner-tap` route

**Files:**
- Create: `src/lib/partners/taps.ts` (shared values and the server handler; no React)
- Create: `src/app/api/partner-tap/route.ts`
- Test: `src/lib/partners/taps.test.ts`

**Interfaces:**
- Consumes: `count_partner_tap` from Task 1, `PARTNERS` from `@/lib/partners/partners`, `Allow` and `rateLimiterFromEnv` from `@/lib/http/rate-limit`, `serviceClient` from `@/lib/plus/server`, and `withCors` and `preflight` from `@/lib/http/cors`.
- Produces:
  - `export const TAP_BUTTONS = ['call', 'website'] as const; export type TapButton = typeof TAP_BUTTONS[number];`
  - `export const TAP_PLACES = ['partners', 'answer'] as const; export type TapPlace = typeof TAP_PLACES[number];`
  - `export type Tap = { partner: string; button: TapButton; place: TapPlace };`
  - `export function parseTap(text: string, listed: ReadonlySet<string>): Tap | null`
  - `export type TapDeps = { allow: Allow; listed: ReadonlySet<string>; count(tap: Tap): Promise<void> };`
    - Pass `count` as a no-op when there is no service client.
  - `export async function handlePartnerTap(request: Request, deps: TapDeps): Promise<Response>`

- [ ] **Step 1: Write the failing tests in `taps.test.ts`**

Use `listed = new Set(['ankhora'])`, an `allow` that returns true, and a `count` spy. Write these tests:
- `it('counts a listed partner tap sent as text/plain')`
  - Send a `POST` whose body is `JSON.stringify({partner:'ankhora',button:'call',place:'partners'})`, with `content-type: text/plain;charset=UTF-8`.
  - Expect a 204 response, `count` called once with `{partner:'ankhora',button:'call',place:'partners'}`, and the `cache-control` header equal to `no-store`.
- `it('counts nothing for an unlisted partner')`
  - Send `partner: 'egytranscript'`.
  - Expect 204 and `count` not called.
- `it('counts nothing for a bad button or place')`
  - Send `button: 'sms'`, then `place: 'home'`.
  - Expect 204 and `count` not called.
- `it('counts nothing for an empty, non-JSON or over-1KB body')`
  - Expect 204 and `count` not called.
- `it('counts nothing when rate-limited')`
  - Use an `allow` that returns false.
  - Expect 204 and `count` not called.
- `it('still answers 204 when counting throws')`
  - Use a `count` that rejects.
  - Expect 204.
- `it('limits by the first x-forwarded-for address')`
  - Expect `allow` to have been called with `'1.2.3.4'` for `x-forwarded-for: 1.2.3.4, 5.6.7.8`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/lib/partners/taps.test.ts`
Expected: FAIL. The module `./taps` is not found.

- [ ] **Step 3: Implement `taps.ts`**

`handlePartnerTap` works in this order:
1. Rate limit, keyed on the first `x-forwarded-for` address, or `'unknown'`.
2. Read `request.text()`, and stop if it is over 1024 characters.
3. Run `parseTap`.
4. Run `count` inside a `try`.

It always returns `new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })`.

- [ ] **Step 4: Implement `route.ts`**

Follow `src/app/api/plus/checkout/route.ts`:
- `allow` comes from the Global Constraints values.
- `listed` is `new Set(PARTNERS.map(p => p.id))`.
- `count` calls `client.rpc('count_partner_tap', { p_partner, p_button, p_place })` when `serviceClient()` is non-null. Otherwise it resolves without doing anything.
- Export `POST`, which wraps the response with `withCors`.
- Export `OPTIONS`, which uses `preflight`.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/lib/partners/taps.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/lib/partners/taps.ts src/lib/partners/taps.test.ts src/app/api/partner-tap/route.ts
git commit -m "feat: /api/partner-tap counts a tap on a listed partner and always answers 204"
```

### Task 3: The card sends taps

**Files:**
- Create: `src/lib/partners/send-tap.ts` (browser only)
- Modify: `src/components/partner-card.tsx`
- Modify: `src/components/home-screen.tsx:632`, which passes `place="partners"`
- Test: `src/components/partner-tap.test.tsx` (new). It is kept out of `partner-card.test.tsx` because the main checkout has uncommitted edits to that file.

**Interfaces:**
- Consumes: `Tap`, `TapPlace` from Task 2, and `apiUrl` from `@/lib/http/api-base`.
- Produces:
  - `export function sendTap(tap: Tap, nav: Pick<Navigator, 'sendBeacon'> | undefined = globalThis.navigator, fetcher: typeof fetch = fetch): void`
    - It never throws.
    - It uses `sendBeacon(apiUrl('/api/partner-tap'), new Blob([JSON.stringify(tap)], { type: 'text/plain' }))`.
    - When `sendBeacon` is missing or returns false, it uses `fetcher(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {})`.
  - `PartnerCard` props become `{ partner: Partner; language: Language; place: TapPlace }`.
    - `place` is required on purpose. The uncommitted partner-topics work in the main checkout renders `PartnerCard` in `agent-panel.tsx`. When it lands on this branch, the type check makes it choose `place="answer"`.

- [ ] **Step 1: Write the failing tests in `partner-tap.test.tsx`**

Mock `@/lib/partners/send-tap`. Write these tests:
- `it('a click on Call sends a call tap for this place')`
  - Render `<PartnerCard partner={ankhora} language="en" place="partners" />` and click the Call link.
  - Expect `sendTap` to have been called with `{ partner: 'ankhora', button: 'call', place: 'partners' }`.
- `it('a click on the logo sends a website tap')`
  - Use `place="answer"`.
  - Expect `{ partner: 'ankhora', button: 'website', place: 'answer' }`.
- `it('a middle-click on the logo also counts')`
  - Fire `auxClick` with `button: 1`.
  - Expect one website tap.
- `it('the links keep their href and are not blocked')`
  - Expect the Call link to keep `href="tel:+201554461157"`.
  - Expect the logo link to keep `href="https://ankhoraegypt.com/"`.
  - Expect `fireEvent.click` to return `true`, meaning the default action was not prevented.

Write the `send-tap` unit tests in the same file, importing the real module with `vi.importActual`:
- `it('sendTap uses a text/plain beacon')`
  - Expect the beacon's URL to end with `/api/partner-tap`.
  - Expect the Blob's `type` to be `'text/plain'`.
- `it('sendTap falls back to keepalive fetch when the beacon is refused')`
  - Use `sendBeacon` returning `false`.
  - Expect `fetcher` to have been called with `keepalive: true`.
- `it('sendTap never throws')`
  - Use a `sendBeacon` that throws and a `fetcher` that rejects.
  - Expect no throw.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/components/partner-tap.test.tsx`
Expected: FAIL. The module `send-tap` is missing, and `PartnerCard` has no `place` prop.

- [ ] **Step 3: Implement `send-tap.ts`, the card's handlers, and the `home-screen.tsx` prop**

- The logo link gets `onClick` and an `onAuxClick` that checks `event.button === 1`. Both call `sendTap({ partner: partner.id, button: 'website', place })`.
- The Call link's `onClick` sends `button: 'call'`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/components/partner-tap.test.tsx src/components/partner-card.test.tsx src/components/home-screen.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/partners/send-tap.ts src/components/partner-card.tsx src/components/home-screen.tsx src/components/partner-tap.test.tsx
git commit -m "feat: partner cards report call and website taps without waiting"
```

### Task 4: Whole-branch checks

- [ ] **Step 1: Type check and lint**

Run: `npx tsc --noEmit` and `npx eslint .`
Expected: no errors.

- [ ] **Step 2: Run the full test suite**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=3`
Expected: all tests pass. If a test times out under load from other sessions, rerun that file on its own before calling it a failure.

- [ ] **Step 3: Check the content-security policy allows the beacon**

Run: `grep -n "connect-src" src/lib/http/csp.ts`
Expected: `connect-src` already allows the API origin used by `/api/agent`. If it doesn't, add the same origin and commit.

- [ ] **Step 4: Report**

Report the branch name, the commits, and what is still needed before this can be used:
- Merging into `feat/store-build`.
- Running the migration on the production Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` set in Vercel.
- A deploy.

None of these happens without the owner's go-ahead.
