# Store privacy answers (draft)

Written 1 December 2026 from what the code does today. **Check each answer against the exact wording of Apple's App Privacy questions and Google's Data safety form on the day you fill them in**: both change, and both need the lawyer's sign-off. If the code changes, these answers must change with it. The matching claims in `docs/` and in the privacy policy are guarded by `src/lib/legal/legal.test.ts`.

## What the app collects, in one table

| Data | Where it goes | Why | Linked to the person? | Kept until |
|---|---|---|---|---|
| Email address | Supabase | Sign-in and account | Yes | Account deleted |
| Sign-in provider id (email link, Apple, Google) | Supabase | Sign-in | Yes | Account deleted |
| User id (random) | Supabase | Links a person to their rows | Yes | Account deleted |
| Audience choice | Supabase (signed in) and the device | Show what fits | Yes | Account deleted |
| Step check-ins: answer, cost, private note | Supabase | What people say | Yes (own rows); public only as totals | Account deleted |
| Stories, optional first name | Supabase | Shared after a person checks them | Yes (private); published copy has no account | Account deleted |
| Place ratings, added places, confirmations, reports, blocked list | Supabase | What people say, moderation | Yes (private); public only as totals or without account | Account deleted |
| Questions to the AI summary | Our server, then Anthropic | Write the summary | Not stored by us | Not stored by us; Anthropic's terms apply |
| Map area (box about 3 km wide) | OpenStreetMap servers (overpass-api.de, overpass.private.coffee) | Find places | Not stored by us; the servers see an internet address | Their rules apply |
| The partner list and new partner logos, when the Partners screen is opened | Our website (Vercel) | Show partners | Not stored by us; the host sees an internet address | Its rules apply |
| Map tiles requested | tile.openstreetmap.org | Show the map | Not stored by us | Their rules apply |
| Exact location | Stays on the device | Centre the map, only when the person presses the button | Never leaves the device | Not kept |
| Journey, AI agreement | The device only | Remember progress and permission | Never leaves the device | Cleared when the account is deleted in the app, or when the app is removed |

No advertising network, no analytics, no crash-report service, no tracking across other apps or sites. The only advertising is the Paid partner listing: everyone sees the same list, and it uses nothing about them. Declare it under Play’s “Contains ads” and in Apple’s age rating (docs/STORE_LISTING.md).

## Apple: App Privacy ("nutrition label")

Proposed answers. Apple counts data sent to a third-party partner as collected.

| Apple data type | Collected? | Linked to identity | Used for tracking | Purpose |
|---|---|---|---|---|
| Contact info: Email address | Yes | Yes | No | App functionality |
| Identifiers: User ID | Yes | Yes | No | App functionality |
| User content: Other user content (stories, notes, ratings, places) | Yes | Yes | No | App functionality |
| User content: the AI question | Sent to a third party for processing, not stored by us | No | No | App functionality. Decide with the lawyer whether to declare it |
| Location: Coarse location (the map area sent to OpenStreetMap) | Sent to a third party, not stored by us | No | No | App functionality. Decide with the lawyer whether to declare it |
| Location: Precise location | No (stays on the device) | | | |
| Usage data, diagnostics, purchases, contacts, health, browsing history | No | | | |

Other Apple points
- **Sign in with Apple** must be offered whenever another social sign-in is. It is built in `src/lib/backend`.
- **Account deletion** inside the app is required: built (person icon, then "Delete my account…").
- **User-generated content** (guideline 1.2): reporting, blocking a person (under a story or an added place, undone on the account screen), banning an account, a published moderation promise, and the ability to remove content are all built.
- **AI**: permission is asked before a question is sent, and an answer can be reported. Check the current wording of the guideline on sharing personal data with third-party AI.
- **Review notes** need a test account with sample data. Create one in Supabase and list it in the notes.

## Google Play: Data safety form

| Question | Proposed answer |
|---|---|
| Does the app collect or share user data? | Yes |
| Is all data encrypted in transit? | Yes (HTTPS to our servers, Supabase and the providers) |
| Can people ask for their data to be deleted? | Yes: in the app and at the delete-account page (`/delete-account`) |
| Personal info: email address | Collected, required for an account, account management and app functionality, not shared except with our database provider as a processor |
| Personal info: user ids | Collected, app functionality |
| App activity / user-generated content (stories, ratings, places) | Collected, app functionality. Published stories are shown to other people without the account |
| Approximate location | Sent to OpenStreetMap servers for finding places, not stored by us. Declare as shared with a third party unless the lawyer treats the provider as a service provider |
| Precise location | Not collected (stays on the device) |
| Messages, photos, files, contacts, health, financial info, web browsing | Not collected |
| Advertising ID | No: there is no ad software, and the partner listing reads no identifier |
| Independent security review | No |

Other Google points
- A **privacy policy URL** is required: `/privacy`.
- The **AI-generated content policy** asks for in-app reporting of offensive AI output: built (Report under an AI answer).
- The **target Android API level** is whatever Google requires on the day; the Capacitor shell sets it (phase 5).
- A new **personal developer account** may need a closed test with a minimum number of testers over a minimum number of days. Check the current rule before planning the launch date.
