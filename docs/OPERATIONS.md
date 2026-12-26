# Running Ma’aya

What a person has to do to keep the app honest and up. Written 1 December 2026 for a very small team: today that is the founder as moderator and source reviewer. Names go in `PRODUCT.md`.

## Every week

| Task | How | If it fails |
|---|---|---|
| Source expiry | A GitHub Action calls `/api/health` every Monday and fails, which emails the owner, if a source is within 7 days of its review-by day | Re-read the official page (below) |
| Uptime | Point a free uptime monitor at `/api/health`. Alert when it is not 200, or when the body says `"status": "attention"` | Check the host's status, then the logs |
| Moderation queue | Open `/moderate`: stories waiting, places waiting, open reports | See "Moderation" |

The source check asks `https://maayaapp.com/api/health`. Set the repository variable `HEALTH_URL` (Settings, Secrets and variables, Variables) only to check another site.

## Source review (whenever a batch is due, and whenever the alert fires)

A source past its review-by day disappears from the app and from the AI summary on its own, so a late review is safe but leaves a gap.

1. Open the official page the procedure cites (its URL is in `src/knowledge/procedures/catalog.ts`, or `digital-egypt.ts` for the 26 Digital Egypt services: see `docs/SOURCE_READING.md` for reading them in one go).
2. Compare it with the steps. Anything the page states that the catalog does not, or the other way round, changes the catalog. Never add a step, fee, date or eligibility rule the page does not state.
3. For a page that still says the same, add its source id to a new round in `src/knowledge/procedures/renewals.ts`, so the id keeps its first date. Where the steps change, update `checkedAt` to today. A government or Central Bank page that states no price gets a `reviewBy` up to 90 days later; news, prices, charities, companies and agencies abroad get up to 30. Give the batches different days: the tests fail if more than a fifth of all sources fall due on one day. Edit `notEstablished` if the page now states a fee or similar.
4. If the page no longer exists or says something different, change the steps or remove the procedure. Tell people through the support page if it affects someone mid-journey.
5. `npm test`, deploy, check `/api/health` says `ok`.

New sources: the page's host must be in `src/knowledge/sources/allowlist.ts`. Adding a host is a decision made by a named person after reading the site.

## Moderation

- A person reads every story before it is shown, and every report. The promise is public (terms and support page), so keep to it. Pick a response time you can keep, write it in the terms after the lawyer has seen it, and block out the time.
- **Publish** only what is true to the author's own experience and has no private details. Reject accusations of a crime or misconduct, named private people, adverts, hate, and anything you cannot judge.
- **Reports**: "Take the story down", "Reject the place" or "Resolve, no action". Resolve every report you open so the queue shows what is left.
- **Listing reports** (a place from the directory or OpenStreetMap): the queue shows the name, phone and position. For a directory listing (`dir-…`), add the code to `scripts/places-removed.txt`, rebuild (`docs/PLACES_DATA.md`) and deploy. Treat a personal phone number as urgent. An OpenStreetMap listing is corrected on openstreetmap.org.
- **Ban the author** when someone is abusive or spamming. "Ban and remove everything they wrote" rejects all their stories and places. A banned account can still read the app and delete its own account. To undo, use Unban under Banned accounts.
- A story with private details already published: reject it at once (it vanishes), then look at the author.
- Sock-puppet risk: anyone can sign up, so confirmations and ratings can be inflated by a few fake accounts. Public totals count only accounts with a confirmed email that are at least 2 days old, and one account can confirm at most 30 places a day. The 5-person and 3-confirmation thresholds still apply. **Turn on email confirmation in Supabase** (Authentication, Providers, Email): without it nobody counts. Watch for several accounts acting on the same place, and ban them.
- **Report hold:** a story or place reported by 3 or more of those established accounts disappears from the public lists until you resolve the reports. Open `/moderate`, read it, then publish, reject or resolve. A stranger cannot hide content with new accounts, because new and unconfirmed accounts do not count.
- **Add a second moderator.** Ask them to sign up in the app first. Then in the Supabase SQL editor, run `insert into public.moderators (account_id) select id from auth.users where email = 'their@email';`. They then see `/moderate`. To remove: `delete from public.moderators where account_id = (select id from auth.users where email = 'their@email');`. Share the weekly checklist with them and agree who covers which week.

## Place directory (every three months)

The map's directory of 23,000 places in Greater Cairo is a snapshot of open data. Rebuild it every three months and before each store submission: `python scripts/build-places.py <release>`, then `npm test`, then deploy. Steps, coverage and limits are in `docs/PLACES_DATA.md`. To remove a business number on request, add its id to `scripts/places-removed.txt` and rebuild.

## What is hosted

Ma’aya is the Android and iPhone apps. The hosted site keeps only what they and the stores need: the server route for AI answers, `/privacy`, `/terms`, `/support`, `/delete-account`, the moderation page `/moderate`, and the files that let links open the apps. Its home page only points to the stores: set `GOOGLE_PLAY_URL` and `APP_STORE_URL` once the listings exist. The app screens appear in a browser only on a developer’s machine (`npm run dev`), or on a test deployment with `WEB_APP=1`.

Moderators sign in on `/moderate` itself. Add `https://your-domain/moderate` to the Redirect URLs in Supabase (Authentication, URL configuration).

## Search engines

Set `SITE_URL` to the website's https address once there is a domain. `/sitemap.xml` then lists the public pages and `/robots.txt` points to it. Until then the sitemap is empty.

## Switches (no new release needed)

Set on the host (Vercel: Settings, Environment Variables), then redeploy or wait for the next request:

| Setting | Value | Effect |
|---|---|---|
| `AI_SUMMARY_ENABLED` | `false` | The AI summary stops. People see the reviewed passages as written. Works in the website and the store apps |

Use the first at once if the AI says something wrong or harmful, or the model bill spikes.

## Money and quotas

- Set a monthly spend limit in the Anthropic console. The AI route also limits each caller (10 questions a minute). With Supabase set up the limit is shared across servers (`/api/health` shows `sharedRateLimit`), and a daily cap stops the whole service at `AI_DAILY_LIMIT` questions (default 2000) a day. Set `RATE_LIMIT_SECRET` to a long random string so callers cannot be guessed. The daily cap is a safety net, not a budget: keep the spend limit too.
- Watch the model bill the first weeks. Each summary is short, at low effort.

## Ma'aya Plus (paid passes)

- Passes: 1 month 60 EGP, 12 months 600 EGP, paid once by card on Kashier's page (the account takes pounds only; foreign cards are converted by their bank). Nothing renews and no card is kept. Prices live in `src/features/plus/passes.ts`.
- Needs `KASHIER_MERCHANT_ID`, `KASHIER_SECRET_KEY`, `KASHIER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `SITE_URL` in Vercel (all server-only), and the migration `20261209000000_plus.sql` run once in Supabase. `/api/health` shows `features.plus` when all are set. Without them the buttons say Plus cannot be bought and nothing is charged.
- In Kashier's dashboard, point webhooks at `https://<site>/api/plus/webhook`. Start with `KASHIER_MODE` empty (test keys, test cards). Set it to `live` only with live keys, after one full test payment, refund and webhook replay.
- Only the webhook starts Plus, and only for a signed message whose order, amount (EGP) and status match. A payment with the wrong amount is marked `review`: see it under "Plus subscriptions" on /moderate and check it with Kashier.
- Free AI questions: `AI_FREE_PER_DAY` (default 1) a day with a free account, `AI_FREE_SIGNED_OUT_PER_DAY` (default 1, never more than the account's) without one. The day turns over at midnight Cairo time. Signed-out callers are counted by the device code the app keeps, with a cap of 20 times that for one internet address. After the signed-out question, the app asks the person to make a free account; after the account's questions, it offers Plus.
- With `STEPS_NEED_PLUS=1`, maayaapp.com gives someone without Plus one full AI answer in 24 hours (`FREE_FULL_PER_DAY` in `src/features/plus/access.ts`), counted by device and address even when signed in. It takes no free question. A follow-up or further question offers Plus. The phone apps are not affected.
- Partners: kept in the `partners` table, changed in the Supabase dashboard with no deploy (`docs/PARTNERS.md`). Needs the migration `20261212000000_partners.sql` run once in Supabase. Until it runs, the website serves the copy built into it, so nothing breaks either way.
- Story credits: a story a moderator moves to `published` pays its author banked AI questions, spent after the free one of the day (design: `docs/superpowers/specs/2026-12-09-story-credits-design.md`). Needs the migration `20261210000000_story_credits.sql` run once in Supabase. Until it runs, the AI keeps working as before only if the old `use_ai_question` is still there, so run it before the new code is deployed. The numbers are one row in `reward_settings` (`per_story` 10, `balance_cap` 50, `per_week` 2): change them in the SQL editor with `update public.reward_settings set per_story = 5;`, no deploy needed. The share screen says 10 (`creditsNote` in `share-copy.ts`), so changing `per_story` means changing that line and deploying. A ban deletes the person's unspent credit. A published story that is hidden later keeps what it paid, and the weekly limit bounds that.
- Agent: before the one-step answer, an agent on `MAAYA_LOOP_MODEL` (default Haiku 5.5) decides which services to open, with two tools: search the services and open one to read its reviewed passages. At most 5 model turns and 4 services per question. Its answer goes through the same citation check, so it can cite only sources it opened. A reply that fails the check is asked for once more, then left to the one-step answer. If that fails the check too, the person is shown the checked passages as written, never the model's words or an error. On a follow-up where the router picks no service, the one-step answer reads the services of the previous answer (`about` in the request). If it gives up or fails, the router and the one-step answer run as before, on the same free question. A failure writes `[agent] loop failed (status N)` or `[agent] loop gave up (status none)`, never the question. If it says not covered without opening any service, it is asked once to open the closest one first. If it still opens nothing, the router and keyword search get a second look, as before the agent, and the one-step answer runs on what they find. Set `MAAYA_AGENT_LOOP=0` and redeploy to switch the agent off. With `MAAYA_ROUTER_LOG=1` each question also writes `[agent] loop opened: <service ids>; searches N; turns N; ended <outcome>`, with no question text.
- Question router: a small model (`MAAYA_ROUTER_MODEL`, default Haiku 5.5) picks which services a question is about before the answer. It does not use up the free question. A failed call writes `[agent] router failed (status N)`. To see what it picks, set `MAAYA_ROUTER_LOG=1` in Vercel and redeploy: each question then writes `[agent] router picked: <service ids or none>` with no question text. Remove the setting and redeploy afterwards, so the privacy page stays true.
- Refunds: refund in Kashier's dashboard. Its refund message takes the time back. A refund the dashboard does not send to the webhook must be undone by hand in Supabase (`select public.refund_plus('<order id>')` as the service role).
- Not for the store apps: they show where to buy, never a buy button (Apple and Google require their own in-app purchase for digital goods).

## Backups and restore

- Supabase takes backups on paid plans (and point-in-time recovery on higher ones). The free plan has none: **use a paid plan before launch**.
- Do one restore drill before launch: restore a backup into a scratch project, apply `supabase/migrations`, and check an account, a story and a check-in are there. Write the date you did it here: _not done yet_.
- Tell the lawyer the backup window, because the privacy policy says deleted data leaves backups "when those backups expire".

## Sign-in by email code

Google refuses to sign anyone in from the browser inside Facebook, Instagram and other apps, so those visitors sign in with a code sent to their email.

One-time setup:

1. Create a free Brevo account and authenticate `maayaapp.com` (Senders, domains). Add the records it shows in Namecheap under Advanced DNS. Do **not** change Mail Settings to Custom MX: that stops the forwarding of support@maayaapp.com. If a sender asks for an MX record, it is the wrong sender for this domain. The domain already has an SPF record for forwarding; if Brevo asks for SPF, add its `include` to that record rather than making a second one.
2. In Brevo, create an SMTP key.
3. In Supabase, Authentication, Emails, SMTP Settings: host `smtp-relay.brevo.com`, port `587`, the login and SMTP key from Brevo, sender `no-reply@maayaapp.com`, sender name `Ma'aya`.
4. In the Supabase email templates **Magic link** and **Confirm signup**, add the code: `<p>Your Ma'aya code: {{ .Token }}</p>`.
5. Set `NEXT_PUBLIC_SIGN_IN_METHODS=google,email` in the Vercel production settings and deploy.
6. Test from inside Instagram with an address that has no account.

Do step 5 only after the others: before it, no email option is shown.

## Support

- One inbox, `NEXT_PUBLIC_SUPPORT_EMAIL`, read by a named person. Deletion requests from people who cannot sign in come here: delete the account in the Supabase dashboard (Authentication, Users), which removes everything it wrote, then reply to say it is done.
- A person reporting a story with their own private details: reject the story first, then reply.

## Secrets

- `ANTHROPIC_API_KEY` and the Supabase service role key stay on the host only. The Supabase anon key and URL are public by design.
- Rotate a key at once if it appears anywhere public. The store apps hold none of the private keys, so no app update is needed.
- The Android upload key and the Apple signing certificate: keep copies in a password manager. Losing the Android upload key means asking Google to reset it.

## Releasing

1. `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` (CI runs these on every push).
2. Website: deploy. The store apps call the website, so a server change reaches them straight away.
3. Store apps: only when the pages themselves change (copy, screens, sources, legal text). Run `npm run build:native`, `npx cap sync`, build, raise the version, upload. See `docs/STORE_BUILD.md`.
4. A source or legal-text change is a pages change, so it needs a store release for people on the app. Until they update, they see the older text. Keep that in mind before promising a correction.

## If something goes wrong

| What happened | First step |
|---|---|
| The AI said something wrong or harmful | Set `AI_SUMMARY_ENABLED=false`. Read the report. Fix the sources if the cause was a bad passage |
| A published story shows private details | Reject it in `/moderate`. Then ban or contact the author, and tell the person it concerns |
| A source is wrong | Fix the catalog, deploy. If people could act on it today, switch the AI summary off until the apps update |
| Supabase is down | The pages, sources and saved journeys still work. Sign-in, shared content and ratings do not |
| A key leaked | Rotate it, then check usage for the period |
| Someone asks for their data | Point them to Delete my account, or delete it for them from the dashboard |
