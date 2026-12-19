# Building the Google Play and App Store apps

Ma'aya is these store apps: its screens are bundled inside a Capacitor shell. The hosted site only serves the AI answer route, the legal and account pages and moderation, and its home page points to the stores. The pages and the reviewed sources live on the phone, so guidance, the saved journey and the legal pages work offline. The AI summary, the places search, sign-in and everything shared between people call the deployed website and Supabase.

```
npm run build:native   →  out/      (static pages; the API routes and the website-only page.web.tsx pages are left out on purpose)
npx cap sync           →  android/ and ios/ get a fresh copy of out/ and the plugins
```

## Before the first upload (these cannot be changed later)

1. **App id.** It is `com.maayaapp.app`, taken from the domain **maayaapp.com**. Both stores treat the id as permanent, so **buy the domain before the first upload**, and change the id now if you end up with a different one. It is written in these places, and `src/infrastructure/native/app-id.test.ts` fails if they differ:
   - `capacitor.config.ts` (`appId`)
   - `android/app/build.gradle` (`namespace` and `applicationId`), `android/app/src/main/res/values/strings.xml`, and the folder `android/app/src/main/java/com/maayaapp/app` with the `package` line in `MainActivity.java`
   - `ios/App/App.xcodeproj/project.pbxproj` (`PRODUCT_BUNDLE_IDENTIFIER`)
   - the iOS URL name `com.maayaapp.app.auth` in `ios/App/App/Info.plist`

   Once the domain is yours and the hosted site is on it, set: `SITE_URL=https://maayaapp.com` and `APP_ID=com.maayaapp.app` on the host; `NEXT_PUBLIC_API_BASE=https://maayaapp.com` when building the apps; `https://maayaapp.com/moderate` in Supabase's Redirect URLs; and a support mailbox on the domain as `NEXT_PUBLIC_SUPPORT_EMAIL`.
2. **The sign-in return address** `maaya://auth` is registered in `android/app/src/main/AndroidManifest.xml` and `ios/App/App/Info.plist`, and must also be listed under Redirect URLs in Supabase (Authentication, URL configuration). Another Android app can register the same scheme, so this is the weaker option. PKCE means a stolen code is still useless. The stronger option needs a domain you own, and is the last step before launch:
   1. Set `APP_ID`, `ANDROID_SHA256_FINGERPRINTS` (from the Play signing key, Play Console, App integrity) and `APPLE_TEAM_ID` on the host. The website then serves `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` (both answer 404 until set).
   2. Add an `https` intent filter with `android:autoVerify="true"` for `/auth/*` to `AndroidManifest.xml`, and the `applinks:your-domain` entry to the iOS Associated Domains capability.
   3. Add a page at `/auth/callback` on the website, and make the app listen for that address and use it as the sign-in return. List it under Redirect URLs in Supabase. Test on a real device, then remove `maaya://auth`.
3. **Icon master.** `resources/` is drawn from the mark in `public/maaya-mark.svg` (a lowercase m with a route inside it, under an apostrophe for a sun, on ink). If the mark changes, run `node scripts/make-icons.mjs` to redraw `icon-only.png`, `icon-foreground.png` and the splash images, then:
   ```powershell
   npx @capacitor/assets generate --android --ios --iconBackgroundColor '#371144' --splashBackgroundColor '#FEF9EF'
   ```
4. **Server address.** The app calls the AI summary on the deployed site, and reads the partner list from it (docs/PARTNERS.md). Set `NEXT_PUBLIC_API_BASE` to it, and `CORS_EXTRA_ORIGINS` on the site only for a staging address. The site already allows `capacitor://localhost` (iPhone) and `https://localhost` (Android).

## Build environment

Put these in the shell, or in `.env.local`, before `npm run build:native` (see `.env.example`):

`NEXT_PUBLIC_API_BASE`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_OPERATOR_NAME`, `NEXT_PUBLIC_SUPPORT_EMAIL`.

They are baked into the pages at build time, so a change needs a new build and a new store release. The Supabase anon key is public by design. Never put the service role key, `ANTHROPIC_API_KEY` in any of them: those stay on the website's server.

## Android

Needs JDK 21 and the Android SDK with platform 37 (Android Studio's SDK Manager installs it).

If Gradle stops at once with "Unable to establish loopback connection" on Windows, Java cannot open a socket file in the temp folder. Point it at another folder that exists, for that shell, then build again:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.gradle\tmp"
```

```powershell
$env:JAVA_TOOL_OPTIONS = "-Djdk.net.unixdomain.tmpdir=$($env:USERPROFILE -replace '\\','/')/.gradle/tmp"
```

```powershell
npm run build:native
npx cap sync
cd android
./gradlew assembleDebug        # android/app/build/outputs/apk/debug/app-debug.apk
```

For the store, make a signing key once and keep it (and its passwords) somewhere safe: **if you lose it you cannot update the app.** Prefer Play App Signing, so Google holds the final key and you only keep the upload key.

```powershell
& "$env:USERPROFILE\jdk21\bin\keytool.exe" -genkeypair -v -keystore "$env:USERPROFILE\maaya-upload.jks" -alias maaya -keyalg RSA -keysize 2048 -validity 10000
```

Keytool asks for the passwords itself. Use a new key for each app: do not reuse another app's keystore. Copy the `.jks` file and write the passwords down in two separate safe places.

To build the signed bundle, run this from the repository folder. It asks for the passwords, builds the app, signs the bundle and checks the signature:

```powershell
./scripts/build-android-release.ps1
```

The bundle is `android/app/build/outputs/bundle/release/app-release.aab`. By hand, with the four variables below set, `./gradlew bundleRelease` does the last step.

`android/app/build.gradle` signs the release bundle when these four are set in the shell, and builds it unsigned when none are:

| Variable | Value |
|---|---|
| `MAAYA_UPLOAD_STORE_FILE` | Full path to `maaya-upload.jks`, kept outside the repository |
| `MAAYA_UPLOAD_STORE_PASSWORD` | The keystore password |
| `MAAYA_UPLOAD_KEY_ALIAS` | `maaya` |
| `MAAYA_UPLOAD_KEY_PASSWORD` | The key password |

Never write them into a file in the repository. Upload the `.aab` in Play Console to Internal testing first.

Raise `versionCode` in `android/app/build.gradle` for every upload.

## iPhone and iPad

This needs a Mac with Xcode and an Apple Developer account. It cannot be done from Windows, so the build runs on Codemagic's Macs from `codemagic.yaml`. One-time setup, all in the user's own accounts:

1. Done 11 December 2026: the App ID `com.maayaapp.app` is registered (Apple team 4WR28TXMZK) and the App Store Connect record "Ma’aya: Egypt step by step" exists, Apple ID 6846024751 (in `codemagic.yaml`).
2. The App Store Connect API key: Codemagic already holds the Apple team's key under the name `codemagic` (key K768BN5SXV, App Manager, added for Molokheya). A team key covers every app on the team, so Ma'aya uses it too. Only if it is ever revoked: make a new one in App Store Connect (Users and Access, Integrations), add it in Codemagic (Settings, Integrations, Developer Portal) and put its name in `codemagic.yaml`.
3. Signing: the workflow uses the Codemagic CLI (as Molokheya does), because the automatic route found no profile. In the Codemagic app's Environment variables, the group `signing` must hold `CERTIFICATE_PRIVATE_KEY_B64` (secure): the Apple team's distribution certificate private key, base64 on one line. Molokheya's app has the same variable; Codemagic cannot show it back, so paste it from where it is kept. With a brand-new key instead, the first build makes a new distribution certificate (Apple allows only a few per team).
4. In Codemagic, add this repository (it is private, so connect the GitHub account that owns it) and choose the workflow `ios-testflight` on branch `feat/store-build` (`main` has no `codemagic.yaml`).
5. Start a build. It builds the pages, makes the signing files, raises the build number and sends the app to TestFlight. Sending it from TestFlight to review stays a click in App Store Connect.

Accounts are on (Supabase values in `codemagic.yaml`, Google only). Before review, add Sign in with Apple (guideline 4.8): the capability on the app id, the Apple provider in Supabase, and `apple` in `NEXT_PUBLIC_SIGN_IN_METHODS`.

**Sign in with Apple in the iPhone app uses the phone's own sheet** (Face ID), not Apple's web page in a browser sheet (a blank white page on a real iPhone, 15 December 2026). The pieces: `ios/App/App/MaayaAppleSignIn.swift` (a small plugin inside the app, registered by `MaayaBridgeViewController`), `ios/App/App/App.entitlements` (`com.apple.developer.applesignin`, set as `CODE_SIGN_ENTITLEMENTS` in the Xcode project), and `src/infrastructure/native/apple-sign-in.ts` on the page side. The identity token goes to Supabase with `signInWithIdToken({ provider: 'apple' })`. Two things must be set in the accounts, or the sheet fails and the app falls back to the browser page:
1. The **Sign in with Apple** capability on the App ID `com.maayaapp.app` (Apple Developer, Identifiers). Enable it before the next build. Enabling it invalidates the old App Store profile, and `fetch-signing-files --create` makes a new one that carries the entitlement.
2. In Supabase, Authentication, Sign In / Providers, Apple: add `com.maayaapp.app` to the Client IDs next to the Services ID `com.maayaapp.signin`, comma separated. The token's audience is the bundle id, and Supabase refuses a token whose audience is not listed.
Android and the website keep the browser page (the Services ID route).

The steps below are the by-hand route on a Mac.

1. `npm run build:native`, `npx cap sync`, then `npx cap open ios`.
2. In Xcode: select the App target, Signing and Capabilities: choose your team and set the bundle id. Add the **Sign in with Apple** capability (required, because Google sign-in is offered too).
3. Set the version and build number, choose "Any iOS Device", then Product, Archive, and upload to App Store Connect. Test in TestFlight before submitting.
4. In App Store Connect add the privacy answers from `docs/STORE_PRIVACY_ANSWERS.md`, the privacy policy URL (`/privacy` on the site), and review notes with a test account.

`ITSAppUsesNonExemptEncryption` is set to false because the app uses only the standard encryption of HTTPS. Confirm that with your lawyer or the Apple export-compliance questions.

## What the app does as a native app

| Feature | How | Notes |
|---|---|---|
| Works offline | Pages, reviewed sources, the legal pages and the saved journey are on the phone | A notice says what still works. The AI summary, places search, ratings and sign-in need a connection |
| Share | The phone's share sheet, for a procedure's sourced steps | Shares only reviewed content, the official link and the date checked |
| Location | The phone's own prompt, only when "Use my location" is pressed | Approximate only (Android asks for `ACCESS_COARSE_LOCATION`); never sent to us or saved |
| Reminders | A local notification 2 days later, scheduled on the phone | No push service or server. The text does not say which procedure. No exact alarm (the permission is removed in the manifest), so Android may show it a little late |
| Sign-in | Email link, Google and (Android) Apple return through `maaya://auth`; Apple on iPhone uses the phone's sheet | PKCE, so no session travels in a web address |

Push notifications from a server are not built. If wanted later, they need an Apple push key and a Firebase project, and a table of device tokens (which would also need to be in the privacy policy).

## What was checked, and what was not

Checked in this repository: the static export builds without the API routes; the screens behave correctly with the native pieces replaced by stand-ins (`src/infrastructure/native/native.test.ts`, `src/components/home-native.test.tsx`); the website's two routes allow only the two app origins.

On 2 December 2026 `./gradlew assembleDebug` succeeded on Windows with JDK 21, Android platform 37 and the loopback fix above.

Not checked: a signed release bundle, running on a real phone or emulator, the iPhone project (no Mac here), sign-in return links on a device, and the store review itself.

## Before submitting to a store

- Replace the placeholder app id (see above) and the icon master.
- Fill in `NEXT_PUBLIC_OPERATOR_NAME` and `NEXT_PUBLIC_SUPPORT_EMAIL`, and take the "draft" notice off the legal pages only after the lawyer signs off.
- Create the review account with sample data, and say in the review notes how to reach each feature and that moderation is by a person.
- Say in the review notes where blocking is: “Block this person” under a story or an added place, undone on the account screen.
- Run through `docs/STORE_PRIVACY_ANSWERS.md` against the forms' current wording.

## Updates without a store release

Every production deploy also builds the app pages and publishes them at `/app-update/` (`scripts/vercel-build.mjs`). An installed app downloads a newer copy and uses it from its next start. Screens, guides, dates and wording need no new release.

- A new release is still needed for a native change: a plugin, a permission, an icon, a Capacitor version.
- Added or upgraded a native plugin? Add it to `src/infrastructure/app-update/shell.json` and set `minBuild` to the first store build that contains it, so older apps keep their own pages. A test fails until the list matches.
- The public values the published pages are built with are in `src/infrastructure/app-update/app-env.json`; keep them the same as `codemagic.yaml` (a test checks).
- A bad update: deploy the previous commit again. It becomes the newest one.
- Apple guideline 2.5.2: send fixes, content and design tweaks over the air. Put a large new feature through review.
