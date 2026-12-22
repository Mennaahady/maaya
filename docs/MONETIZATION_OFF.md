# Monetization is off

Since 21 December 2026 nothing in Ma'aya asks a person for money, and no business is listed because it paid to be listed. The founder asked for this "until we have a plan". One switch controls it: `MONETIZATION` in `src/features/plus/monetization.ts`. It is `false`.

## What the switch hides

| Where | While it is off |
| --- | --- |
| The website's lock on later steps and fees (`stepsLocked()`, `next.config.ts`) | Off, even if `STEPS_NEED_PLUS=1` is still set on the host. Every visitor reads the whole service. |
| Account screen | No "Ma'aya Plus" section: no prices, no passes, no promo code box, no status. |
| Home and share screens | No balance chip in the top bar and no "extra free answers" note on the story form. The balance is not even fetched. Extra answers are still granted and spent behind the scenes. |
| Account screen | No "Extra AI questions" section either (the story reward explanation and balance). Extra questions are still granted and spent behind the scenes. |
| Answer box | The "free questions used up" message no longer mentions Plus or a price. A signed-in person is told to come back tomorrow, and the "Get Plus" button is gone. The follow-up offers of Plus are gone. |
| Sign-in text | No longer says "keep Plus on any phone". |
| Explore | The "Paid partners" button is gone, and no partner list is read, so no answer shows a partner card. |
| `POST /api/plus/checkout` | Answers 503 "unavailable" even with every payment key set. |

## What it does not touch

- The free daily AI questions (`AI_FREE_PER_DAY`, 3 in production by the founder's choice, and the signed-out limit). They keep the AI's cost in check.
- The free-app cards (Egypt Trains and the others). They cost the reader nothing.
- The server routes that settle money already taken: the Kashier webhook, `/api/plus/purchase`, and Apple's and Google's notifications. A payment made earlier, or by an old app, is still granted or refunded correctly. The one person who paid keeps their Plus.
- The moderators' page, which still lists Plus orders.

## What the code cannot do

1. **The iPhone app.** Build 10 (in Apple's review) still has the Plus screen inside it and has no live updater, so only a new iPhone build removes it. Build 10 should not be released. The next iPhone build carries this change.
2. **The Android app.** A production deploy publishes the new bundle under `/app-update/`, and the installed app (build 4 and later) picks it up the next time it opens.
3. **The legal pages.** The Terms still describe Plus, the 12 December lock, and "Paid partner" listings, and the Privacy page still names Kashier, Apple and Google Play as payment processors. Those words are the lawyer's to change. Until then the pages describe more than the app does, not less.
4. **The store listings.** The Google Play and App Store descriptions and in-app purchase products were not changed here.
5. **The Vercel setting `STEPS_NEED_PLUS=1`** can stay or be removed. It does nothing while the switch is off.

## Turning it back on

Change `MONETIZATION` to `true`, rebuild, and run the tests. `src/features/plus/monetization.test.ts` states that the switch is off, so it must be changed with it. The account, answer-box and home-screen tests have "with Plus on" cases that cover the other direction. The "come back tomorrow" wording in `agent-copy.ts` (`...NoPlus`) stays unused while it is on. The sign-in text in `account-copy.ts` was shortened for good, and its old Plus clause is in git history.
