# App updates without a store release

Approved by the founder on 17 December 2026 ("Yes, set it up").

## Why

The Android and iPhone apps carry their own copy of the screens and guides, so a fix or a re-read reaches them only with a new store release. The founder expects to keep changing Ma'aya for years. The AI already runs on the server and needs nothing.

## Approaches

1. **Over-the-air bundle (chosen).** The app downloads a new copy of its pages from maayaapp.com. Screens and guides update, offline use stays.
2. Guide data only. Safest with Apple, but every screen change still needs a release.
3. The app loads the live website. No offline use, and Apple may refuse it as a repackaged website.

## Design

- `@capgo/capacitor-updater`, self-hosted. All its Capgo addresses are blank and its own checking is off, so nothing goes to Capgo.
- Every production deploy builds the app pages too and publishes `/app-update/latest.json` and a zip of them (`vercel-build`).
- At start the app confirms it loaded, switches to an already downloaded newer bundle, then looks for a newer one and downloads it. A download is used at the next start of the app, never in the middle of use.
- A bundle that fails to start is rolled back by the plugin and not downloaded again.
- A bundle is only taken from maayaapp.com, and its SHA-256 is checked.
- `src/lib/app-update/shell.json` lists the native plugins and the oldest store build that has them all. A test fails when a plugin is added without it, so an old app is never given pages that need a plugin it lacks.
- To undo a bad update, deploy the previous commit: it becomes the newest bundle.

## Limits

- One store release is needed on each store to put the updater in.
- Native changes (plugins, permissions, icons, Capacitor versions) still need a release.
- Apple guideline 2.5.2 bars downloaded code that adds or changes features. Fixes, wording, guides and design tweaks go over the air. A large new feature goes through review.
