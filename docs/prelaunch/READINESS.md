# Readiness before launch (17 December 2026)

Branch `prelaunch`, committed on this computer on 17 December. It is not pushed or deployed, no migration has run in
production, and every new switch is off. The fix for the cut-off sun on Home is already live on its own.
Read `BASELINE.md` for what existed before, and `RUNBOOK.md` for running it.

## Recommendation

| Part | Recommendation |
|---|---|
| Office pages and the local checklist | Ready to ship. They need no moderator, account or model. |
| Tailored journeys, companion memory, expiry list inside the app | Turn on after the privacy page describes what is kept on the device. |
| Recent reports and "Right now" | **Keep off** until a moderator and a backup are named and both migrations have run. |
| Phone notifications for expiry | **Keep off** until a test on a real Android phone and a real iPhone. |

**Before any deploy:** this branch also holds the improvement work of 17 December and three services of 15 December
that are not live. A deploy from this branch publishes those too.

**Owner's decision, 17 December:** every feature is switched on in `.env.production`, including the two recommended to stay
off. Before this is deployed: run the migrations, name the moderator and backup, have the lawyer read the new privacy
paragraphs, and test phone notifications on a real Android phone and a real iPhone before the store submissions.

## Readiness

| Capability | Built | Tested | Ready for public use |
|---|---|---|---|
| 1. Office pages and evidence | Yes | Automated and screenshots | Yes, with the gaps below |
| 2. Recent reports | Yes | Automated, simulated data only | No: no moderator, migrations not run |
| 3. Tailored journeys | Yes | Automated and screenshots | After the privacy text |
| 4. Expiry reminders | Yes | Automated and screenshots | In-app list: after the privacy text. Phone alerts: no |
| 5. Companion memory | Yes | Automated and screenshots | After the privacy text |

| Capability | What it does | Evidence | Gaps | Switch | Fallback |
|---|---|---|---|---|---|
| 1. Office pages | 12 Cairo passport offices, what each is stated to do, what to prepare, "No recent visits reported here", reached from Explore, places and checklists | `features/offices/*.test.ts`, `office-view.test.tsx`, `office-flow.test.tsx` | 83 of 108 facts await a person. The "Ma'aya researched" label is never shown, because no fact has that status yet. Authority name and date are shown, not links (owner's rule of 3 December). On the website, the steps under "What to prepare" need Plus after the first | none | "No source says. Ask before you go." Expired facts are withheld |
| 2. Recent reports | Service and paper fields, preview, take-back, repeated-paper notices for a moderator, "Right now" from 2 or more people in 60 minutes | `office-community-db.test.ts` (real Postgres in memory), `queue.test.ts`, `current-queue.test.tsx`, `office-reports-recent.test.tsx` | Never run against a real Supabase project. No signed-in pass in a real browser | `NEXT_PUBLIC_MAAYA_RECENT_REPORTS` | The earlier 14-day summary. Offline: "Current wait unavailable" |
| 3. Tailored journeys | A few questions that change documented steps, review before saving, several checklists, safe move from the old single checklist | `rules.test.ts`, `collection.test.ts`, `tailor-form.test.tsx`, `tailored-flow.test.tsx` | On the website the three pilot services are locked without Plus, so only Plus users there get the questions | `NEXT_PUBLIC_MAAYA_TAILORED_JOURNEYS` | One checklist, as today |
| 4. Expiry reminders | A date typed by the person, lead times, exact alert days shown first, 9 a.m. Cairo, generic notification text | `expiry.test.ts`, `expiry-alerts.test.ts`, `expiry-reminders.test.tsx` | No real-device test of scheduling, permission, restart or tap | `NEXT_PUBLIC_MAAYA_EXPIRY_REMINDERS`, `..._ALERTS_ANDROID`, `..._ALERTS_IOS` | The dated list inside the app, which never says "Scheduled" |
| 5. Companion memory | Next step on Home, "What Ma'aya remembers", forget one or all, a separate yes before ticked steps go to the AI, other accounts hidden | `companion-flow.test.tsx`, `next-step.test.tsx` | Forgetting cannot erase questions already sent to the AI service, and the screen says so | `NEXT_PUBLIC_MAAYA_COMPANION_MEMORY` | The saved checklist as today |

## Office coverage

"Listed" means the authority's page names that service for that office. Every dated cell was recorded on
17 December 2026 and is shown in English and Egyptian Arabic.

| Office | Area it serves | Egyptian passport (Egyptians) | Residence (foreigners living here) | Visa extension (visitors) | Opening hours |
|---|---|---|---|---|---|
| Abbasiya | yes | listed | listed | listed | yes |
| Heliopolis | yes | listed | listed | listed | not stated |
| El Bouth El Islamiya | yes | listed | listed | listed | not stated |
| Hadayek El Qubba | yes | listed | not stated | not stated | not stated |
| Rod El Farag | yes | listed | not stated | not stated | not stated |
| 15 May | yes | listed | not stated | not stated | not stated |
| Amireya | yes | listed | listed | listed | not stated |
| Dar El Salam | yes | listed | not stated | not stated | not stated |
| Madinaty | yes | listed | listed | listed | not stated |
| New Cairo | yes | listed | listed | listed | not stated |
| City Stars mall desk | yes | listed | not stated | not stated | not stated |
| Maxim mall desk | yes | listed | not stated | not stated | not stated |

The full worksheet, one row for each fact, is `office-evidence.csv`.

## For the owner

1. Name the moderator and a backup in `RUNBOOK.md`.
2. Have a person check, for each office: the papers and fees the branch asks for, the exact location, the opening
   hours (11 offices), and whether the offices marked "not stated" handle residence and visas.
3. Update the privacy page for expiry dates, several saved checklists, the AI progress permission, paper categories
   in reports and "Right now" reports, and have the lawyer approve it.
4. Test phone notifications on a real Android phone and a real iPhone: allow, refuse, withdraw, restart, tap.
5. Decide whether guidance screens should show authority links. The brief asks for them; the rule of 3 December
   says no.

## Checks

- `npm test`: 2651 passed, 3 skipped, 180 files passed and 2 skipped. Before this work: 2540 passed.
- `npm run lint`, `npm run typecheck`, `npm run build`, `npm run build:native` (placeholder settings): passed.
- `npm run sources:check`: run for the one office page only (unchanged).
- Screenshots: `screenshots/states-en.png` and `screenshots/states-ar.png`, at 360 by 640. Community numbers in them
  are **simulated** and labelled. No sideways scrolling, also with larger text.

**Not done:** real devices, an Android or iPhone app build, migrations against a real database, signed-in use in a
real browser, the paid live AI test.

The release scenarios in the brief ran as automated tests and scripted screenshots, not as a person's walk-through.
"Two checklists and a new expiry date" is covered by separate tests, not one end-to-end run.

## Migration and rollback

1. Run `20261220000000_office_visit_details.sql`, then `20261221000000_office_queue_now.sql`. Both only add. An app
   that does not know the new columns keeps reading and sending reports.
2. Deploy with the switches off. Then turn on one at a time, each with its own deploy.
3. To roll back a feature, remove its switch and deploy. Do not drop tables.
4. To roll back the code, deploy the earlier build. The old app still reads the open checklist, because it is copied
   to the old storage key. Other saved checklists and expiry dates stay on the device and are not shown until the new
   code returns. Phone alerts already scheduled stay scheduled.
