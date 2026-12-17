# Store privacy answers (draft)

Written 1 December 2026 from what the code does today. **Check each answer against the exact wording of Apple's App Privacy questions and Google's Data safety form on the day you fill them in**: both change, and both need the lawyer's sign-off. If the code changes, these answers must change with it. The matching claims in `docs/` and in the privacy policy are guarded by `src/features/legal/legal.test.ts`.

## What the app collects, in one table (a build with accounts)

| Data | Where it goes | Why | Linked to the person? | Kept until |
|---|---|---|---|---|
| Name, as the sign-in provider gives it | Supabase | Greeting, and the operator's list of accounts | Yes | Account deleted |
| Email address | Supabase | Sign-in and account | Yes | Account deleted |
| Sign-in provider id (email link, Apple, Google) | Supabase | Sign-in | Yes | Account deleted |
| User id (random) | Supabase | Links a person to their rows | Yes | Account deleted |
| Audience choice | Supabase (signed in) and the device | Show what fits | Yes | Account deleted |
| Step check-ins: answer, cost, private note | Supabase | What people say | Yes (own rows); public only as totals | Account deleted |
| Stories, optional first name | Supabase | Shared after a person checks them | Yes (private); published copy has no account | Account deleted |
| Place ratings, added places, confirmations, reports, blocked list | Supabase | What people say, moderation | Yes (private); public only as totals or without account | Account deleted |
| Free AI questions used today | Supabase (signed in, per account and day) or a scrambled internet address (signed out, up to a day) | Keep the daily free limit | Yes if signed in | Account deleted, or a day |
| Ma’aya Plus purchase on the website: pass, amount, date, end date | Supabase; the card itself goes only to Kashier | Give the pass, keep a sales record | Yes while the account exists; the sales record stays without the account | Account deleted; the sales record is kept |
| Ma’aya Plus purchase inside the app: the store's transaction id (Apple transaction id, or Google order id and purchase token), the product, the pass, whether it was a test, date. The person's account id is sent to the store with the purchase so the purchase can be tied to the account | Apple or Google (they take the payment and hold the card); our server checks it with them; Supabase keeps the record | Give the pass, never give one transaction twice, take time back after a refund, keep a sales record | Yes while the account exists; the record stays without the account | Account deleted; the record is kept |
| Extra AI questions earned from published stories: a count, and a record of which story paid out and when (no story text) | Supabase | Thank people whose story a moderator published with extra free AI questions | Yes (private) | Account deleted; the count also goes if the account is banned |
| Questions to the AI summary | Our server, then Anthropic | Write the summary | Not stored by us | Not stored by us; Anthropic's terms apply |
| Map area (box about 3 km wide) | OpenStreetMap servers (overpass-api.de, overpass.private.coffee) | Find places | Not stored by us; the servers see an internet address | Their rules apply |
| The partner list and new partner logos, when the Partners screen is opened | Our website (Vercel) | Show partners | Not stored by us; the host sees an internet address | Its rules apply |
| Map tiles requested | tile.openstreetmap.org | Show the map | Not stored by us | Their rules apply |
| Exact location | Stays on the device | Centre the map, only when the person presses the button | Never leaves the device | Not kept |
| Journey, AI agreement | The device only | Remember progress and permission | Never leaves the device | Cleared when the account is deleted in the app, or when the app is removed |

No advertising network, no crash-report service, no tracking across other apps or sites, and no analytics in the apps. The website, not the apps, counts visits with Vercel Web Analytics (no cookies; see the privacy policy), so these store answers do not change. The only advertising is the Paid partner listing: everyone sees the same list, and it uses nothing about them. Declare it under Play’s “Contains ads” and in Apple’s age rating (docs/STORE_LISTING.md).

## First release: a build without accounts (the Supabase values are not set)

The build made on 5 December 2026 has no Supabase values, so nothing is sent for an account, a story, a rating, a check-in or a place added. Use this section for that build. If you ship a build with the Supabase values, use the sections after this one instead.

What still leaves the phone in that build:
- The map area (a box about 3 km wide) goes to OpenStreetMap servers when places are searched. A person's exact location stays on the device.
- The question typed for an AI summary goes to our server and on to Anthropic, only after the person agrees, and only once `ANTHROPIC_API_KEY` is set. We do not store it.
- Opening the Partners screen asks our website for the list, so the website sees an internet address.

Google and Apple were read on 6 December 2026. Google counts data sent off the device as collected, whoever receives it. Apple counts it only when you or a partner can access it for longer than the request needs, and its page does not say how to treat a service provider such as Anthropic, so the question text is for the lawyer.

| Google Data safety question | Proposed answer |
|---|---|
| Collects or shares any required data type? | Yes |
| Encrypted in transit? | Yes |
| Can people ask for their data to be deleted? | Yes, by writing to support@maayaapp.com. We keep nothing about a person, but the form asks the question, so the lawyer should confirm the wording |
| Location: approximate | Collected and shared (the map area goes to OpenStreetMap). Optional (only when places are searched). Purpose: app functionality. Not processed ephemerally by OpenStreetMap, so do not claim that |
| App activity: the AI question | Only if the AI summary is on. Collected, processed ephemerally by us, shared with Anthropic as a service provider only if the lawyer agrees it is one. Optional. Purpose: app functionality |
| Personal info, user ids, messages, photos, files, contacts, health, financial info | Not collected |
| Device or other ids, including advertising id | Not collected |
| Account creation and the deletion URL | Not needed: the app has no accounts in this build |

| Apple data type | Proposed answer |
|---|---|
| Coarse location (the map area) | Sent to OpenStreetMap, a service we call directly, not an SDK. Disclose it unless the lawyer agrees it is discarded in real time. Not linked to identity, not used for tracking, purpose App Functionality |
| Other user content or Search history (the AI question) | Only if the AI summary is on. Sent to our server and Anthropic, not stored by us. Lawyer decides |
| Contact info, identifiers, usage data, diagnostics, purchases | No |
| Used for tracking | No |

## Apple: App Privacy ("nutrition label")

Proposed answers. Apple counts data sent to a third-party partner as collected.

| Apple data type | Collected? | Linked to identity | Used for tracking | Purpose |
|---|---|---|---|---|
| Contact info: Name | Yes | Yes | No | App functionality |
| Contact info: Email address | Yes | Yes | No | App functionality |
| Identifiers: User ID | Yes | Yes | No | App functionality |
| User content: Other user content (stories, notes, ratings, places) | Yes | Yes | No | App functionality |
| User content: the AI question | Sent to a third party for processing, not stored by us | No | No | App functionality. Decide with the lawyer whether to declare it |
| Location: Coarse location (the map area sent to OpenStreetMap) | Sent to a third party, not stored by us | No | No | App functionality. Decide with the lawyer whether to declare it |
| Location: Precise location | No (stays on the device) | | | |
| Purchases: Purchase history | Yes. The Plus pass bought in the app is recorded against the account (see the table above) | Yes | No | App functionality |
| Usage data, diagnostics, contacts, health, browsing history | No | | | |

Other Apple points
- **Sign in with Apple** must be offered whenever another social sign-in is. It is built in `src/infrastructure/backend`.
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
| Personal info: name | Collected, required for an account, account management and app functionality, not shared except with our database provider as a processor |
| Personal info: email address | Collected, required for an account, account management and app functionality, not shared except with our database provider as a processor |
| Personal info: user ids | Collected, app functionality |
| App activity / user-generated content (stories, ratings, places) | Collected, app functionality. Published stories are shown to other people without the account |
| Approximate location | Sent to OpenStreetMap servers for finding places, not stored by us. Declare as shared with a third party unless the lawyer treats the provider as a service provider |
| Precise location | Not collected (stays on the device) |
| Financial info: purchase history | Collected: which Plus pass was bought in the app and when, tied to the account. Card and payment details are handled by Google Play and never reach us. Required for the feature, app functionality, not shared |
| Messages, photos, files, contacts, health, other financial info, web browsing | Not collected |
| Advertising ID | No: there is no ad software, and the partner listing reads no identifier |
| Independent security review | No |

Other Google points
- A **privacy policy URL** is required: `/privacy`.
- The **AI-generated content policy** asks for in-app reporting of offensive AI output: built (Report under an AI answer).
- The **target Android API level** is whatever Google requires on the day; the Capacitor shell sets it (phase 5).
- A new **personal developer account** may need a closed test with a minimum number of testers over a minimum number of days. Check the current rule before planning the launch date.
