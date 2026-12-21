# Ma’aya Plus inside the iPhone and Android apps

> **Removed on 21 December 2026.** The founder made the apps completely free. The `@capgo/native-purchases` plugin is no longer in `package.json`, the Android and iPhone projects, or `capacitor.config.ts`, and `nativeBridge()` is gone from `src/features/plus/store-client.ts`, so a store build has no way to sell anything. The server routes that check purchases (`/api/plus/purchase`, Apple's and Google's notifications) stay, so a purchase made earlier is still settled. The products `com.maayaapp.app.plus.month` and `com.maayaapp.app.plus.year` still have to be taken off sale in App Store Connect and Google Play Console, and the stores' "in-app purchases" declarations and descriptions updated. What follows describes how it worked, for the day it is brought back.

Written 15 December 2026. The founder chose to sell Plus inside the apps and to do the purchase checking ourselves, with no RevenueCat. Website, iPhone and Android buyers share one Plus: every purchase, wherever it is made, adds time to the same `plus_access` row of the signed-in Ma’aya account.

Nothing here was tried against a real Apple or Google test environment. See "What was and was not checked" below.

## 1. Design note

### The plugin: `@capgo/native-purchases` 9.0.1

- Peer dependency `@capacitor/core ^9.0.0` (read from the npm registry on 15 December 2026), so it installs cleanly next to Capacitor 9. Licence MPL-2.0.
- iPhone: StoreKit 2, iOS 15 and up (our project targets iOS 16). Android: Google Play Billing Library 9.1.0 (`android/build.gradle` in the package), `minSdk 26`, `compileSdk 37`, the same as `android/variables.gradle`.
- It hands the app exactly what a server can check: on iPhone the signed transaction (`jwsRepresentation`) and the `appAccountToken`; on Android the `purchaseToken` and the obfuscated account id. It can leave a purchase open until our server has answered (`autoFinishTransactions: false`), then `finishTransaction` (iPhone) or `consumePurchase` (Android).
- Why not the others: `capacitor-plugin-cdv-purchase` lists peer `@capacitor/core ^6 || ^7 || ^8`, not 9. `@revenuecat/purchases-capacitor` needs RevenueCat, which the founder ruled out. The Capawesome plugin needs a paid licence key and a private registry, and we have no budget.
- Risk: it is a small project (one company). If it is dropped, the only code that touches it is `src/features/plus/store-client.ts`; the server does not depend on it.

### Products

| Pass | Product id (same on both stores) | Apple type | Google type |
|---|---|---|---|
| 1 month | `com.maayaapp.app.plus.month` | Non-Renewing Subscription | One-time product (in-app), consumed after it is granted |
| 12 months | `com.maayaapp.app.plus.year` | Non-Renewing Subscription | One-time product (in-app), consumed after it is granted |

Both are bought once and never renew, exactly like the website passes. A Consumable on Apple also works: the server accepts both types. On Google a one-time product can be bought again only after it is consumed, so the app consumes it once the server has granted it. Buying again adds time to what is left (same as the website).

Prices are set in the stores and the app shows the store's own price text (`Product.priceString`). `src/features/plus/passes.ts` is used only by the website. The stores take a share, so the founder decides whether to match the website prices.

### How a purchase is tied to the signed-in account

1. When the person buys, the app passes their Supabase user id (a random UUID, no name or email) as `appAccountToken`. Apple requires a UUID there. On Android the plugin sets it as Google's obfuscated account id. Both stores keep it with the purchase.
2. The app sends the store's proof to `POST /api/plus/purchase` with the person's Supabase access token.
3. The server finds the account from the access token, never from the body.
4. The server asks the store, and reads the account the store holds for that purchase (Apple's signed `appAccountToken`, Google's `obfuscatedExternalAccountId`). If it is missing or is not the signed-in account, nothing is granted (`wrong-account`). That stops one account using another account's purchase, and a purchase restored on a second account.
5. `grant_store_pass` records the store transaction id, and adds the time once.

### What the server checks (`src/features/plus/store/`)

Apple (`apple.ts`), no Apple key needed:
- The signed transaction's header carries a three certificate chain. It must end in Apple Root CA - G3, pinned by its SHA-256 fingerprint (`63:34:3A:BF:...:91:79`, as Apple publishes it). Each certificate must be signed by the next and be in date, the leaf and intermediate must carry Apple's two receipt signing marks, and the ES256 signature must verify with the leaf. This uses Node's `crypto` only.
- Then: `bundleId` is `com.maayaapp.app`; the product is one of the two we sell; the type is Non-Renewing Subscription or Consumable; the environment is Production, or Sandbox while test purchases are allowed (the App Store review uses Sandbox); it is not a Family Sharing copy; it has no `revocationDate`.

Google (`google.ts`), service account in `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`:
- The server signs a request as the service account (RS256), swaps it for a short lived access token, and calls `purchases.products.get` for `com.maayaapp.app`, the product and the token. It requires `purchaseState` 0 (paid; 2 is pending and kept open; 1 is cancelled), no promo or rewarded purchase type, an order id, and not fully refunded. The order id is the transaction id; the purchase token is kept for later questions.
- The key is only an environment variable. It is never in the repo or the app.
- After a grant the server acknowledges the purchase with Google (best effort), so Google does not refund it after three days. The app then consumes it so it can be bought again.

Database (`supabase/migrations/20261218000000_store_purchases.sql`):
- `store_transactions` (primary key `store, transaction_id`) remembers every transaction. `grant_store_pass(...)` answers `granted`, `already` (same account sends it again), `refunded` (refunded before, nothing returns), `other-account`, `no-account` or `invalid`. It is idempotent, and only the service role can run it or read the table.
- `refund_store_pass(store, transaction)` takes back the time that transaction gave, once.
- `list_plus_people()` now marks a buyer in an app as paid (test purchases are not counted as paid).

Refunds (the stores' messages are never believed without a check):
- Apple: App Store Server Notifications v2 to `/api/plus/apple-notifications`. The notice is a signed message checked the same way as a transaction; `REFUND` and `REVOKE` take the time back.
- Google: Real-time developer notifications through Pub/Sub push to `/api/plus/google-notifications?token=<secret>`. A voided one-time purchase of our app takes the time back. The address carries a secret because the push is not otherwise signed in this setup.
- Not handled: Apple `REFUND_REVERSED` (the time stays taken back; write to support), and Google chargeback review requests.

### The app (`src/features/plus/store-client.ts`, `src/components/plus-panel.tsx`)

- Buy buttons for the two passes show the store's price. Under them: "You pay once ... It does not renew by itself." A Restore purchases button is always shown in the app.
- States: waiting for the store, confirming, bought, pending (the store holds the payment, for example cash or carrier billing on Android), failed (kept open, retried on the next start), purchase made with another account, refunded, store prices not loaded (with Try again). Closing the store sheet shows nothing.
- The app never decides Plus is on: it sends the proof, then asks the server (`plus_until`) how long Plus runs.
- Purchases stay open with the store until the server says they are settled (`finish: true`), so one lost on the way is sent again on the next start, and a purchase that arrives late (a payment that was pending) is picked up while the screen is open.
- The "buy it on the website" line is gone from the app. The promo code box stays on the website only. The Kashier checkout is not reachable in the app (the follow-up offer is already hidden there).

### How the founder's other app, Molokheya, does it (read on 15 December 2026, not changed)

From `app/lib/core/subscription/` and `app/pubspec.yaml` in Molokheya:
- Flutter `in_app_purchase` ^3.2.0, product ids `molokheya_plus_monthly` and `molokheya_plus_yearly`, prices read live from each store.
- Auto-renewing subscriptions: `entitlementFromPurchase` sets `willRenew: true` and works out the expiry on the device as the store's transaction date plus 30 or 365 days. In the three files read there is no call to a server to check the purchase. I did not read the rest of the app, so I cannot say whether a check exists elsewhere.
- Ma'aya differs on purpose: its passes do not renew, one Plus is shared with the website, and the server decides how long Plus runs, so a copied or edited app cannot give itself Plus.
- Same Apple team and Play developer account are shared, so the Paid Apps Agreement and the Play payments profile may already be done. That is not verified: the checklist below asks the founder to confirm instead of assuming.

## 2. What was and was not checked

Checked with unit tests (all of `npx vitest run`, `tsc`, `eslint` pass; see the pull request):
- Apple: a chain built in the tests (same shape as Apple's, a throwaway root) is accepted only when its root is the pinned one; refused when expired, broken, missing Apple's marks, changed, or unsigned; bundle id, product, type, sandbox, family share, revoked.
- Google: the token request, the purchase lookup, pending, cancelled, refunded, promo, test purchases, unknown token, Google down.
- The purchase route: valid, replayed, wrong bundle id, wrong account (also an account that already used the transaction), revoked, refunded earlier, no sign-in, rate limit, bad body.
- The database function in a real Postgres (PGlite) with every migration: granted once, replay, second account, Apple and Google ids apart, adds to time already bought, deleted account, bad pass or store, refund once, replay after refund, permissions.
- The panel: store prices, no website line, no code box, buy, cancel, pending, failed, wrong account, refunded, restore found and none, held purchases at start, Arabic.

NOT checked against any real Apple or Google service. Nothing here has talked to App Store Connect, Apple's servers, Play Console or Google's API. Specifically unverified:
- That the pinned Apple root fingerprint matches the real chain in a real transaction (the fingerprint was read from Apple's published list, and the logic is proven only with a test chain). The first Apple sandbox purchase is the proof.
- Google's `purchases.products.get` on products made in Play Console's newer one-time products screen. Google's reference page shows no deprecation notice, but I could not confirm that such products are readable by this older call. If a purchase option has a "backwards compatible" setting, switch it on. If the call refuses, the fix is to use `purchases.productsv2` (the RTDN page recommends it) in `google.ts`.
- What Google's `purchaseState` shows for a refunded purchase. The refund notice does not depend on it: it uses the order id.
- That the plugin builds and runs on a device (no Android SDK, Xcode or device here). `npx cap sync` was run, so `android/capacitor.settings.gradle`, `android/app/capacitor.build.gradle` and `ios/App/CapApp-SPM/Package.swift` list the plugin. The native build itself was not run.
- Whether Egypt is supported for Apple payouts and for a Google merchant profile. The founder will see this in the first screens of each.

## 3. Steps only the founder can do

Never send passwords or keys in a chat. Paste them only into the store or Vercel pages named here.

### Apple (App Store Connect)
1. Business (Agreements, Tax, and Banking): check whether the Paid Apps Agreement is already Active (Molokheya sells subscriptions under the same Apple team, so it may be). If not, accept it. If you accept it now, add the bank account and the tax forms. In-app purchases do not work before it is Active.
2. The app record (id 6846024751) needs a new build, since the 11 December build has no purchase code. The Apple build runs on Codemagic (see `docs/STORE_BUILD.md`).
3. App, then Monetization, In-App Purchases: create two products of type Non-Renewing Subscription: ids `com.maayaapp.app.plus.month` and `com.maayaapp.app.plus.year`. Fill the display name and description in English and Arabic, choose a price, and add the review screenshot (the account screen with the two buttons). Attach both to the app version you submit.
4. App Information, App Store Server Notifications: set the Production and Sandbox URL to `https://maayaapp.com/api/plus/apple-notifications`, version 2.
5. Users and Access, Sandbox: create at least one sandbox tester. Test in TestFlight.
6. Add the In-App Purchase capability to the app (Xcode, Signing and Capabilities), or confirm it is on for the app id `com.maayaapp.app`.
7. Review notes: give the reviewer a test account, and say Plus is on the Account screen.
8. App Privacy: add Purchases, Purchase History, linked to the person, not used for tracking (see below).

### Google (Play Console and Google Cloud)
1. Setup, Payments profile: check whether the merchant (payments) profile already exists (Molokheya sells subscriptions under the same Play developer account, so it may). If not, create it.
2. Monetize, In-app products: create two one-time products with ids `com.maayaapp.app.plus.month` and `com.maayaapp.app.plus.year`, set the price, activate them. If the purchase option has a "backwards compatible" switch, turn it on.
3. Google Cloud: use or create a project, enable the Google Play Android Developer API, create a service account, and make a JSON key for it. Keep the file private.
4. Play Console, Users and permissions: invite the service account's email and give it permission to view financial data and to manage orders. It can take some hours to apply.
5. Setup, License testing: add the testers' Gmail addresses. Billing can be tested only from a build uploaded to a test track (a closed test is the one that is already planned: 12 testers for 14 days).
6. Optional, for refunds: Monetize, Monetization setup, Real-time developer notifications: make a Pub/Sub topic, let `google-play-developer-notifications@system.gserviceaccount.com` publish to it, add a push subscription to `https://maayaapp.com/api/plus/google-notifications?token=<the secret you chose>`. Google Cloud may ask for a billing account to create a topic. If it does and there is no budget, skip it: refunded passes then keep their time until someone removes it, and that is a small loss to track by hand. This could not be checked.

### Supabase
Run `supabase/migrations/20261218000000_store_purchases.sql` in the SQL editor. Run it after `20261216000000_list_plus_people.sql` (it replaces that function). Another branch (`office-reports`) already uses `20261217000000`.

### Vercel environment variables (server only, never `NEXT_PUBLIC_`)
| Name | What |
|---|---|
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | The whole JSON file from step 3 of Google, as one value |
| `GOOGLE_PLAY_NOTIFICATION_TOKEN` | A long random secret you make up (16 characters or more). Same value in the Pub/Sub push address |
| `STORE_ALLOW_TEST_PURCHASES` | Leave empty while the stores review the apps and while testing. Set to `false` afterwards if you want sandbox and licence tester purchases refused |
| `PLUS_PURCHASE_DAILY_LIMIT` | Optional. Purchase reports a day across everyone. 5000 if empty |

`SUPABASE_SERVICE_ROLE_KEY` is already set for the website's Plus. Apple needs no variable.

### Before any store submission
- Rebuild both apps from this branch's code (the 11 December builds are 79 commits behind, and have no purchase code): `npm run build:native`, `npx cap sync`, then the Android and Codemagic iOS builds.
- The legal pages (`src/features/legal/content.ts`) still say Plus is paid by card on Kashier's page, that in the apps all steps stay free "with free AI questions", and that a refund is asked of our support address. They need to say, with the lawyer's sign-off, that in the apps Plus is bought through Apple or Google Play, that the store takes the payment and handles refunds under its own terms, and that we keep the transaction id and the account id. `src/features/legal/legal.test.ts` guards that text, so change the text and the test together. This was not changed here.

## 4. Store listing, App Privacy and Data safety changes

- **App Privacy (Apple):** add Purchases, Purchase History: collected, linked to the person, not used for tracking, purpose App Functionality. `docs/STORE_PRIVACY_ANSWERS.md` now says so.
- **Data safety (Google):** Financial info, Purchase history: collected, required for the feature, not shared. Card details never reach us. `docs/STORE_PRIVACY_ANSWERS.md` now says so. Also answer the Play Console question about whether the app offers in-app purchases: yes.
- **Kashier:** it stays only on the website (card payment). It is not an SDK in the apps, so it is not a new item for the app labels, but the privacy policy keeps naming it.
- **Accounts:** the Data safety table in `docs/STORE_PRIVACY_ANSWERS.md` already covers accounts. The older first table in that file ("no accounts in this build") is out of date and should not be used.
- **Store description text: not changed.** The English full description is 3,990 of 4,000 characters, so a paragraph saying Plus is paid does not fit without cutting something. The Arabic one has room. Proposed text, for the founder to pick what to trade for it (the store listing test caps both at 4,000 and bans the words verified and official):

  English (about 190 characters, needs about 180 freed in the English description, for example the line "A procedure past its review date is hidden until someone checks it again."):
  ```
  PLUS IS PAID
  Reading and the map are free. Plus is an optional paid pass for unlimited AI questions: 1 or 12 months, bought once in the app, no automatic renewal.
  ```
  Arabic (fits today):
  ```
  معايا Plus مدفوع
  القراية والخريطة ببلاش. Plus تذكرة اختيارية مدفوعة لأسئلة ذكاء اصطناعي من غير حد: شهر أو ١٢ شهر، بتدفعها مرة واحدة من جوه التطبيق، ومبتتجددش لوحدها.
  ```
  Also mention in the Apple review notes and the Play "app content" answers that Plus is paid.

## 5. Not done, to decide later

- The moderator's revenue and orders pages (`list_plus_orders`) still count website sales only. App sales are in `store_transactions`.
- Polling Google's voided purchases list as a second source of refunds, if Pub/Sub is not set up.
- Apple `REFUND_REVERSED`.
- A price comparison: the stores keep a share of each sale, while the website keeps almost all of it.
