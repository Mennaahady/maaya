# Ma’aya launch plan

Written 1 December 2026. Decisions made: **Supabase** for the backend, a **Capacitor shell with the pages bundled** for Google Play and the App Store. Store rules below are from memory of the current policies; check them against the live policy pages before each submission.

## Where we are

Built and tested (all in the repo, 242 tests):
- Guidance from reviewed sources, with 36 procedures: power of attorney, e-Visa, help numbers, four from the Customs Authority, the residence permit appointment, and 26 read from the Digital Egypt portal on 1 December 2026 (seven ration card services, national ID replacement, birth, death, marriage and divorce certificates, criminal record, driving and vehicle licences, traffic fines, insurance number, travel declarations, notary appointment).
- Audience choice (Egyptian, foreign resident, visitor) that changes what is shown.
- Places map: a built-in directory of 23,000 places in Greater Cairo (22 kinds: schools, clinics, pharmacies, mechanics, plumbers and more, from Overture Maps open data, see `docs/PLACES_DATA.md`), live OpenStreetMap places elsewhere, directions and Google ratings on request. Tradespeople and kiosks are thin in any open data, so they depend on people adding places.
- The AI summary, grounded in the reviewed sources only, with citations checked.
- The logic for agreement, cost ranges, ratings and redaction, and the share and check-in forms.
- Journey saved on the device. Ma’aya name and the decluttered look.

Not built: accounts, a database, moderation, anything shared between people, the store apps, and the legal pages. Everything people write today is lost on reload.

## What blocks what

```
Founder accounts and legal ──────────────┐
(Apple, Google, Supabase, lawyer)        │
                                         ▼
Backend ─▶ People features ─▶ Trust and compliance ─▶ Store build ─▶ QA ─▶ Submit ─▶ Launch
              ▲                                           ▲
Sources (runs alongside, never stops) ───────────────────┘
```

The longest waits are outside the code: store accounts, the lawyer, and Google's testing period for a new personal developer account (verify the current rule). **Start those first, in parallel with everything else.**

## Phase 0: accounts and decisions (founder, start now)

| Item | Why it can't wait | Done when |
|---|---|---|
| Apple Developer Program account | Needed for TestFlight and review. Company enrolment can take longer than personal | Account active, App Store Connect record for Ma’aya created |
| Google Play Console account | A personal account may need a closed test with a minimum number of testers over a minimum number of days before production. Check the rule and start the clock early | Account verified, closed test started |
| Supabase project, EU region | The backend can't go live without it | Project URL and public key in `.env.local`, secret key kept off the repo |
| Lawyer | Data protection law, cross-border transfer (OpenStreetMap, AI provider, Supabase), privacy policy, terms, moderation duties | Engagement signed, first questions sent |
| Trademark agent | The name Ma’aya is not cleared. Re-branding after store listing is costly | Search done in Egypt, classes 9, 35, 42, 45, and Ma’aya plus phonetic matches |
| Domain and email | Store listings need a support email and a privacy policy URL | Domain bought, support address working |
| Two named people | Monthly source review and story moderation | Names written in `PRODUCT.md` |
| API keys | `ANTHROPIC_API_KEY`, optionally `GOOGLE_PLACES_API_KEY` | Set on the host |

## Phase 1: backend foundation (code, built 1 December 2026, waiting on the Supabase project)

- Supabase migrations: profiles, check-ins, cost reports, place ratings, added places and their confirmations, stories, reports, moderators. Row Level Security on every table from the first migration.
- Public reads go through views that leave out account ids. One account counts once, enforced by a database constraint.
- Tests run the migrations and the security rules in a real Postgres, in the test suite, with no Supabase account needed.
- Client module, with a switch that keeps everything off until the keys exist, so the app still runs as it does today.
- Sign-in with email link, and Sign in with Apple and Google. Apple requires its own button when another third-party sign-in is offered.
- Account deletion that removes every personal row, in the app and as a web page.

Done when: the SQL tests pass, a new account can sign in, save a check-in and delete itself, and the app still works with no keys.

## Phase 2: people features on real data (code, built 1 December 2026, waiting on the Supabase project)

- Step check-ins and costs saved to the database, and read back through `computeConsensus` and `summarizeCosts`. "What people say" shows real agreement, split and "not enough yet", never "verified".
- Stories: the share flow submits, the redaction rules hold or block, held stories wait for the moderator, published ones appear in Explore and under the procedure.
- Place ratings: stars on a place, shown only when five different people in the last year have rated it, separate from Google ratings.
- Added places: a new pin is shown as unconfirmed to signed-in people only, so they can confirm it. It shows to everyone after 3 other people confirm it or a moderator approves it. A person cannot confirm their own pin, and one account can add at most 20 a day.
- Report buttons on every story, rating and place, and on the AI summary.
- Moderator page at `/moderate`: held stories, waiting places, reported content, take-down. Banning a person is not built: removing an account's content is done by hand in Supabase for now.

Done when: two test accounts can follow a story from submit through moderation to Explore, and a report takes content down.

## Phase 3: trust and compliance (code built 1 December 2026; the lawyer step is still open)

- Privacy policy, terms of use, support page and delete-account page, in English and Arabic. Drafts in the repo, **final text from the lawyer**.
- Clear permission before a question goes to the AI provider, remembered on the device. A way to report a bad AI answer.
- Answers for Apple's privacy labels and Google's data safety form, written from what we actually collect.
- A short moderation promise users can read, because both stores require one for user-generated content.

Done when: the lawyer has signed off the texts and every store form answer matches what the code does.

## Phase 4: sources (ongoing, never finished)

Launch minimum: at least one reviewed source for each audience, the help numbers, and every source inside its review window on the day of submission. **Met on 1 December 2026**: each audience now has more than one procedure.

| Audience | Covered now | Still to find, from official pages only |
|---|---|---|
| Foreign residents | Residence permit appointment (Ministry of Interior booking site), what a resident can bring back, restricted items, clearing baggage, help numbers | Residence permit renewal and the documents (the booking pages state neither), registering a rental contract |
| Visitors | e-Visa, customs allowances for visitors, restricted items, clearing baggage, help numbers | The e-Visa fee and nationalities (the portal states neither), the tourist police number (no official page found) |
| Egyptians | Power of attorney, seven ration card services, national ID, civil certificates, criminal record, driving and vehicle licences, traffic fines, travel declarations, what a resident can bring back, restricted items, clearing baggage, help numbers | Electricity, property tax and postal services on Digital Egypt (not read yet). Fees and times: none of the pages state them |

Rules: nothing a page doesn't state goes in; every entry has an owner, a check date and a review-by date. **All 36 current sources expire on 31 December 2026** (re-reading steps for the 26 Digital Egypt pages are in `docs/SOURCE_READING.md`), so the monthly review has to start before launch, not after. The weekly check in `.github/workflows/source-expiry.yml` raises the alert, and `docs/OPERATIONS.md` says how to review.

The customs pages say "residents" without saying who that includes. The resident procedure is shown to Egyptians and foreign residents and says plainly that the page does not define the word. Confirm that reading with the Customs Authority before launch.

## Phase 5: store build (code built 1 December 2026; see docs/STORE_BUILD.md)

- Capacitor project wrapping the Next app, pages bundled, calling the server for the AI summary, Google ratings and the database (CORS set for the app's origin).
- Native value, so Apple does not reject it as a repackaged website: offline reading of saved journeys and sources, native share, location through the native permission prompt, and reminders to come back. The reminders are local notifications scheduled on the phone (no push server), and the text never names the procedure.
- Final icon, splash and wordmark. The wordmark is still typeset text.
- Signing, TestFlight build, Play internal test build.
- `apps/mobile_flutter` still carries the old Mashya name and is not used. Delete it when you are ready: it is in git history.

Done when: both builds install on real phones, work offline for saved content, and look right in Arabic right-to-left.

## Phase 6: quality and submission (checks built 1 December 2026; the device work is still yours)

Done in code:
- Accessibility: an automatic check (axe) runs on every screen in English and Arabic, on the legal pages and the moderator page, and a test proves the check catches real problems. Colour contrast, screen readers and real touch cannot be checked automatically.
- Security review: `docs/SECURITY_REVIEW.md` lists what was checked, what was fixed and what is open.
- Banning abusive authors, so the stores' rule about acting on abusive users is met.
- CI runs lint, types, tests (including the database security tests) and both builds on every push.

Still to do by hand, using `docs/QA_CHECKLIST.md`:
- Real-device testing on at least one small Android and one iPhone, English and Arabic.
- Native Arabic review of every string.
- An independent security test of the database rules and the two routes.
- Store listings: screenshots in both languages, descriptions, content rating, a review account with test data and review notes.
- Submit to both. Budget for at least one review round trip with questions or a rejection.

## Phase 7: launch operations (built 1 December 2026; see docs/OPERATIONS.md)

Done in code and docs:
- An uptime and source-expiry endpoint, `/api/health`, and a weekly alert workflow. Set the `HEALTH_URL` repository variable.
- Switches to turn the AI summary and Google ratings off with no release: `AI_SUMMARY_ENABLED=false`, `PLACE_RATINGS_ENABLED=false`.
- A runbook for the weekly, monthly and incident tasks, including moderation and bans.

Still to do:
- Point a free uptime monitor at `/api/health`, and set spend and quota caps at Anthropic and Google.
- Use a paid Supabase plan (backups) and do the restore drill.
- Name the support inbox owner and a moderation response time, and a second moderator.
- No third-party error tracker: the privacy policy says there are no trackers. Use the host's logs.

## Launch cut line

In version 1: accounts, check-ins and costs, stories with moderation, place ratings and pins, the AI summary with consent, the sources above.

Later: push beyond reminders, business offers and partners, more categories, restaurants and service providers, a business directory.

## Risks

| Risk | Effect | What to do |
|---|---|---|
| Name not cleared | Forced rename after listing | Trademark search in phase 0 |
| Google testing period for a personal account | Weeks added before launch | Check the rule and start the test now |
| Apple rejects a thin wrapper | Delay | Ship the native features in phase 5, not after |
| Sources expire | Guidance disappears from the app | Named reviewer and calendar alerts |
| Defamatory or private stories | Legal and store risk | Redaction, moderation, reports, take-down, lawyer |
| Overpass free servers | Places fail at launch | Own server or paid provider before launch |
| AI summary gets something wrong | Trust damage | Answers only from reviewed sources, checked citations, kill switch |
| Data law and cross-border transfer | Launch blocked | Lawyer in phase 0 |

## What cannot be done without the founder

Creating the Apple, Google and Supabase accounts (identity and payment), appointing the lawyer and trademark agent, naming the reviewer and moderator, and providing the API keys.
