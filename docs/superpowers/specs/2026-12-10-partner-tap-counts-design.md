# Partner tap counts: design

10 December 2026. Small change.

## Why

Partners pay Ma'aya a commission on customers Ma'aya sends them: 7.5% for Egytranscript and Freshn. Today Ma'aya has no figure of its own to set against a partner's monthly statement. The order happens at the partner, so Ma'aya can only ever see the step before it: someone tapping the partner's card. A monthly count of those taps is that figure. The owner sends each partner its numbers every month and compares them with the partner's statement.

## Goals

- Count every tap on a partner card's **Call** button and on its **logo**, which opens the partner's website.
- Keep the counts per partner, per button, per place the card was shown (the Partners screen, or under an AI answer), and per calendar month in Cairo time.
- Let the owner read one row per partner per month in Supabase.

## Non-goals

- No code for each customer. The owner chose to count taps only.
- No page where partners read their own numbers. That can come later.
- No tracking past the tap: Ma'aya never learns whether an order followed.

## Anti-goals: failure even if it works

- Storing anything about the person who tapped: no account id, device id, IP address, question text or time of day. The contract promises that Ma'aya shares no user data with partners, and counts with nothing personal in them keep that promise.
- A tap that waits on the count. The call or the website opens at once, even when the server is slow, down, or switched off.
- Counts that anyone holding the public database key can inflate.

## Approaches considered

1. **Through the server (chosen by the owner).** The card sends the tap to a new route on maayaapp.com. The route rate-limits it and adds one to a database count using the server's own key.
   - Hard to inflate.
   - Reuses the rate limiter and server key that the Plus payments already use.
   - Needs `SUPABASE_SERVICE_ROLE_KEY` set in the production settings.
2. **Straight to the database.** The app adds to the count itself using the public key.
   - Less code.
   - Anyone can send fake taps, so the numbers can't be trusted. Dropped.
3. **The partner's own website stats.** The website link already carries `?ref=maaya`.
   - Phone calls are missed.
   - Ma'aya gets no numbers of its own.
   - It depends on the partner keeping stats. Dropped.

## Design

**Database (new migration):**
- A table `partner_taps` with these columns: `partner_id text`, `button text` (`call` or `website`), `place text` (`partners` or `answer`), `month date` (the first day of the month, Cairo time) and `taps integer`.
- Its key is `(partner_id, button, place, month)`.
- Row level security is on, and no policy is given to `anon` or `authenticated`, so the app can't read or write the table.
- A function `count_partner_tap(partner, button, place)` adds one to the row, creating it if needed. Only `service_role` may run it.
- The function checks `button` and `place` against the fixed lists. It accepts a `partner_id` only if it is lowercase letters, digits and hyphens, at most 40 characters.

**Route:** `POST /api/partner-tap` with the body `{ partner, button, place }`.
- It handles cross-origin requests the same way as the existing `/api/plus/*` routes, so the store app can use it.
- It is rate-limited with `rateLimiterFromEnv('partner-tap', …)`: a per-minute limit for each caller and a daily cap. Both are the builder's call; suggested values are 20 a minute and 20,000 a day.
- It checks the partner id against the live partner list (the `partners` table, or the copy built into the app), so ids that aren't listed are never counted.
- It always answers `204`, even when the tap is refused or the backend is off. The response tells a caller nothing.

**Card:** `PartnerCard` gets a `place` prop.
- When either link is clicked, the card sends the tap with `navigator.sendBeacon`, or with `fetch` and `keepalive` where `sendBeacon` isn't available.
- The link isn't blocked or delayed while this happens.
- The Partners screen passes `place="partners"`.
- The card under AI answers passes `place="answer"`. That card belongs to partner-topics work that isn't committed yet in the main checkout. Until that work lands, only the prop exists, and that work adds `place="answer"` when it does.

**Reading the numbers:** a view or saved query, `partner_taps_by_month`, that only the owner reads in the Supabase dashboard. It shows the partner, the month, the calls, the website opens and the total.

## Constraints

- Follow the existing migration style and its database tests (pglite with faked roles, as in `src/lib/backend/rules.test.ts`).
- No sources or links are added to the app's visible text.
- Build in a separate worktree on top of `origin/feat/store-build`. The main checkout holds someone else's uncommitted partner work.

## Left to the builder

- The exact rate-limit values.
- The name of the environment variable for the daily cap.
- The wording of the code comments.
- Whether `sendBeacon` needs a `Blob` with a JSON content type for the route to read the body.
