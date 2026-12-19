# Full steps need Plus, website first

12 December 2026. Status: waiting for approval. Nothing is built.

## Why

Ma'aya's steps are the same for everyone, so someone who can read them free has little reason to buy Plus. The founder decided that the full steps need Plus. Emergency help stays free.

## Goal

On the website, a person without Plus sees enough to know the guide is the right one, and no more. A person with Plus sees everything. The phone apps do not change in this stage.

## Not goals

- In-app purchase in the Google Play and App Store apps. That is the next stage, decided later.
- A lock nobody can get round. The phone apps are free and carry every step inside them, and the GitHub project stays public under AGPL-3.0 (the founder's decision, 12 December), so a determined person can read everything and may legally host it. This stage stops the ordinary visitor.
- New prices. Plus stays 60 EGP for 1 month and 600 EGP for 12 months, paid once.

## Must not happen

- Emergency or harassment help behind payment.
- A Plus member told to buy Plus because something failed to load.
- A search engine shown more than a visitor without Plus is shown.
- The phone apps losing steps or offline use.
- The lock switched on before a real payment has worked.

## Who sees what, on the website

| | Without Plus | With Plus |
|---|---|---|
| Title, who it is for, the questions, the date checked | yes | yes |
| First step | yes | yes |
| Number of further steps | yes | yes |
| Steps 2 onward, fees, what could not be confirmed, source scope lines | no | yes |
| What other people reported paying for a locked step | no | yes |
| `help-numbers`, `domestic-violence-help`, `harassment-help` | everything | everything |

"Steps" means all 88 services in the web app, not only the 33 public guides. Every service has at least 3 steps, so the first-step rule always leaves something locked.

A guide whose sources are overdue shows no steps to anyone, as today.

Wording where the rest would be: "The other {n} steps and the fees come with Plus: 60 EGP a month." with a button to the Plus panel, and the same in Egyptian Arabic. Signed-out people are asked to sign in first, as buying does today. Never say "verified", "official" or "approved".

## Where it applies

1. **Web app** (`src/components/home-screen.tsx`): the answer panel, the saved journey and the road on the home screen.
2. **AI answers** (`/api/agent`): for a web caller without Plus, no answer is written from the model when the question matches a service. They get the preview passages and the locked message, and no free question is used up. A caller with a story credit gets a full answer and one credit is spent; this needs one new database function, because today a credit is only spent after the free question. Free daily AI questions therefore count only in the phone apps.
3. **Public guide pages** (`/guides/...` and `/ar/guides/...`): always the preview, for everyone. Members read the full steps in the web app. The button opens that service there.
4. **Test site and old deployments:** `maaya-test.vercel.app` and past deployment addresses already ask for a Vercel sign-in, so they need nothing.
5. **The progress a browser sends to the AI** (`src/lib/agent/context.ts`): a web caller without Plus could claim every step is done and get their text into the prompt. It must use the preview copy too.

Stories people wrote stay open to everyone, even where they mention steps or costs.

## How

**The browser must not receive locked text.** Hiding it on screen is not enough.

- The website's own scripts carry a preview copy of the catalog: every service, step ids and count kept (saved journeys depend on them), text only for the first step and for the three free services, no fees, no "could not confirm" lines and no source scope lines.
- The phone app build keeps the full catalog. One build-time setting chooses which copy the screens get (`next.config.ts` already branches on `MAAYA_NATIVE_BUILD`).
- A new server route returns one service in full to a signed-in person whose Plus is active (`plus_until()`, already in the database). It refuses everyone else, applies the same stale-source rule as the screens, and is rate limited.
- `/api/agent` checks for Plus without using up a free question. It treats a request from the phone apps (their two known origins) as full. A script can fake that origin; accepted, since the free apps already carry everything.
- No new database tables. The one new database function is run by hand in Supabase, as the earlier ones were.

**Saved journeys.** A free person who already saved one sees step 1 and the locked message for the rest; their ticks are kept. A member's steps are fetched when the journey opens. When Plus ends, the lock returns.

**When something fails.** If a member's full steps cannot be fetched, show the preview with "Could not load your steps. Try again." and a retry button. No sales message.

**Switch.** `STEPS_NEED_PLUS=1` turns the lock on at build time. Unset means the site behaves as it does today. Turning it off and redeploying undoes the lock.

**Search matching.** The web search currently also reads step text. With the preview copy, the existing search tests must still pass; how to achieve that without shipping readable steps is left to the builder.

## Words that stop being true

These ship in the same release as the switch:

- Terms, "Ma'aya Plus" (`src/lib/legal/content.ts`): "Everyone gets the checked steps ... Nothing that keeps you safe or tells you what to do is behind Plus."
- Plus panel (`src/components/plus-copy.ts`): "Checked steps, the map and places stay free for everyone".
- Every website line that offers a free AI question (`agent-copy.ts`, `plus-copy.ts`, the terms) must be rewritten for the website.
- All of them must say: on the website the full steps come with Plus; in the phone apps they are free for now; emergency help is free everywhere.
- `src/components/agent-copy.ts` `freeLimitSteps`: "The checked information below stays free." and its Arabic.
- `src/app/layout.tsx` description: "Free guide for people new to Cairo: ... steps."
- Search titles or descriptions that promise locked content: `metro-tickets` and `metro-subscription` (prices), `phone-registration` and the Arabic `foreigner-work-permit` (fees).
- The terms promise to tell people in the app before a change that matters. So a notice goes up first, as a banner on the website. No banner mechanism exists yet. The phone apps get the new terms wording with their next store release.
- The outreach messages, the ad (paused) and the store description call Ma'aya free. That stays true of the phone apps. Anything pointing at the website must not say the steps are free.

## Order of release

1. Build with the switch off. Deploy. Nothing visible changes.
2. The founder makes one real payment on the live site with their own card, and Plus starts. Claude cannot do this.
3. Show the notice and publish the new wording.
4. Run the new database function, switch on, deploy.
5. Check live: search the site's downloaded scripts and pages for step 2 text in both languages and find none (leave out two later steps that repeat another service's first step word for word: in `sudanese-unhcr-appointment` and `driving-licence-renew`); a test member sees everything; the three free services show everything.

## Done when

- No page, script or route on the website gives locked text to a person without Plus, shown by a test that searches the built site, not only the screens.
- A member sees full steps, fees and journeys in the web app and AI answers.
- The phone app build still contains every step and works offline.
- With the switch off, all current tests pass unchanged.

## Approaches considered

| Approach | For | Against |
|---|---|---|
| **A. Website first** (chosen) | Small enough to ship now; store review untouched | Phone users get free what website users pay for |
| B. Website and phone apps together | One rule everywhere | Needs in-app purchase, payment and tax setup with Apple and Google, at least 15% to them, store review again |
| Also make GitHub private and remove the licence | Closes the easiest way round | Founder chose to stay open; copies already taken keep the licence |
| Hide on screen only | Quickest | The text is still in the page for anyone to read |

## Calls made here, to check

1. The free preview is the first step.
2. Fees are locked too. This includes metro fares, which `/guides/metro-tickets` promises in its title; that title must change.
3. Public guide pages show the preview even to members.
4. A story credit still buys a full answer on the website.
5. The notice runs for 7 days before the switch.
6. Stories stay open to everyone; reported costs are locked with their step.

## Known risk outside this change

The iPhone app already says "Plus is bought on the website, maayaapp.com" (`plus-copy.ts`, `native`). Apple normally rejects apps that point people to payment outside the App Store. Worth fixing before that app is submitted.
