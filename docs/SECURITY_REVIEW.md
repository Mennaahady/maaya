# Security review

Done 1 December 2026 by reading the code and running the checks below. It is a self-review, not an outside test. Before launch, have someone independent review the database rules and the two server routes, and test the store builds on real phones.

## What was checked, and how

| Area | Check | Result |
|---|---|---|
| Database rules | 32 tests run the migrations in a real Postgres, act as the two Supabase roles, and try to break each rule: reading or changing another person's rows, forging an owner, publishing without a moderator, reading the moderator or banned lists, writing after a ban, deleting an account | Pass |
| Personal details | The database refuses emails and runs of 9 or more digits in every text field, so a modified app cannot skip the app's own check | Pass |
| Public views | Only totals for groups of 5 or more people, and nothing that names an account | Pass |
| Secrets | No service-role key in the code or config. Private keys (`ANTHROPIC_API_KEY`, `GOOGLE_PLACES_API_KEY`) are read only by the two server routes | Pass |
| Cross-site scripting | No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `document.write` in the app. Every outside string (stories, OpenStreetMap names, Google names) is rendered as text. Every external link has `rel="noreferrer"` | Pass |
| Links from outside | Source links come from the reviewed catalog. A Google rating link must start with `https://`. Directions use numbers we format | Pass |
| Server-side requests | No route fetches an address a caller supplies. The Overpass query is built from a fixed list of kinds and numbers | Pass |
| AI misuse | The model sees only our reviewed passages and the question, has no tools, and its answer is thrown away unless every sentence cites a source it was given. Questions with an ID, phone or email never reach it | Pass |
| Cross-origin calls | Only `capacitor://localhost` and `https://localhost`, plus listed `https://` staging addresses, may read the routes' answers. No wildcard | Pass |
| Dependencies | `npm audit`: 0 vulnerabilities, production and development | Pass (re-run before each release) |
| Android app | Backup off (it would copy the saved sign-in), no plain-http traffic allowed by default, approximate location only | Pass |
| Website headers | Frame blocking, no-sniff, referrer limit, location only for the site, HSTS | Added this phase |

## Found, and fixed in this phase

1. **No way to act on an abusive person**, only on their content. Moderators can now ban an author. A banned account cannot write anything, and cannot undo its own ban.
2. **No way to stop a feature that goes wrong** without a new release. `AI_SUMMARY_ENABLED=false` and `PLACE_RATINGS_ENABLED=false` switch the AI summary and Google ratings off in the website and the apps.
3. **Missing website headers** (frame blocking, referrer, permissions, HSTS).
4. **A vulnerable development dependency** (`cross-spawn`), fixed by `npm audit fix`.

## Open, in order of importance

| # | Risk | Why it matters | What to do |
|---|---|---|---|
| 1 | **Fake accounts inflating confirmations and ratings. Reduced, not removed.** | Wrong places and fake ratings shown as trusted | Done in code and tested: only accounts with a confirmed email and at least 2 days old count toward public totals; one account can confirm at most 30 places a day; content reported by 3 or more of those accounts is hidden until a person reviews it. Still to do on your side: turn on email confirmation in Supabase (the rule counts nobody without it). A patient attacker with many real mailboxes still gets through, so keep watching the queue. Consider phone verification later |
| 2 | **Rate limits per server instance. Fixed in code, needs a live check.** | The AI summary and Google lookups cost money | Done: a shared per-caller limit in the database (`hit_rate_limit`) plus a daily cap for the whole service (`AI_DAILY_LIMIT`, `RATINGS_DAILY_LIMIT`). If the database is down it falls back to the per-instance limit. Still to do: set `RATE_LIMIT_SECRET`, run the migration on the real project, and set spend caps at Anthropic and Google anyway |
| 3 | **No Content-Security-Policy. Fixed.** | Defence in depth against a future script-injection bug | Done: a strict policy with a fresh nonce per page (no inline scripts or styles, no eval in production), checked in a real browser on a production build with no violations. A test fails if someone adds a style attribute or `next/image`. The store apps load bundled pages and are not covered by it |
| 4 | **The `maaya://` return address can be claimed by another Android app. Mitigated, blocked on a domain.** | Another app could receive a sign-in return | Sign-in uses PKCE, so a stolen code is useless without the verifier kept in the app. Done in code: the website serves `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` once `APP_ID`, `ANDROID_SHA256_FINGERPRINTS` and `APPLE_TEAM_ID` are set. The real fix (Android App Links and iOS Universal Links as the sign-in return) needs a domain you own and a store build: see `docs/STORE_BUILD.md` |
| 5 | **Moderation is one person. Blocked on a person.** | A missed week means stale sources and a growing queue | Code now makes the queue safer: heavily reported content hides itself until reviewed. The second-moderator steps are in `docs/OPERATIONS.md`. Someone still has to be named |
| 6 | **No independent test.** | Self-review misses things | Commission one before launch, scoped to the database rules, the two routes and the sign-in return |
| 7 | **A deleted account can sign up again** with the same address, which clears a ban. | Banned people can return | Accept for now. If it becomes a problem, keep a hash of banned email addresses |
| 8 | **Backups and restore are untested.** | Data loss | Do the restore drill in `docs/OPERATIONS.md` before launch |

## How to re-run

```powershell
npm audit
npm test          # includes the database security tests
npm run lint
npm run typecheck
```
