# Ma'aya website: launch readiness report, 23 December 2026

Branch `launch-readiness`, cut from `f068582`. Nothing is committed, pushed or deployed. This report covers P0 only, as the Wednesday brief asks.

## Verdict

**Ready with revised copy.** The website works for a first-time visitor from LinkedIn on a phone: they see what Ma'aya is, reach a full guide without an account or payment, and have a way to tell us what was missing. The copy differs from the brief in one place on purpose (see "Calls I made"), and the Arabic and one English line need the founder's eye before the post goes out.

Truthful one-sentence invitation: "Ma'aya is a free guide to everyday paperwork in Egypt, in English and Arabic, and it is new, so tell us what was missing."

## What changed, by P0 item

1. **P0.1 Free offer.** No code change was needed. The public guide pages already show every step with no lock (checked on the live site: residence permit appointment has 8 list items and the e-visa guide shows all its steps). When the free AI answers run out, the app already says the checked information stays free and offers the guide, with no upgrade. Not tested in this pass: an existing paying subscriber keeping access (the one paying account has Plus until 16 January 2027).
2. **P0.2 Guests start immediately.** The "Join Ma'aya" sign-up page no longer opens first on the website. It still opens first inside the store apps. Before: a fresh visitor on maayaapp.com gets "Join Ma'aya" (checked on the live site today). After: the guides open at once and sign-in is one tap away on the person icon.
3. **P0.3 Explain the product without pushing search down.** Heading "Life in Egypt, made simpler.", and a visible label "What do you need help with?". The question box is directly under the heading. The two lines that explained the service and said guides are free (with a small daily AI limit) were added and then removed at the founder's request on 23 December, so the home screen carries no explanation text under the box.
4. **P0.4 Empty community content.** "Not enough people yet", "No cost range yet", and similar lines are gone. A step with no reports shows nothing. Verified fees are untouched, and a missing fee is never shown as zero. Thresholds and moderation are unchanged.
5. **P0.5 Feedback route.** A "Help shape Ma'aya" card low on the home screen (dismissal is remembered on the device), a permanent "Give feedback" link in the footer, a button after the last step of a guide in the app and on every public guide, and pages at `/feedback` and `/ar/feedback`. Three questions as the brief lists them. There is no feedback server, so the form opens a draft email in the person's own mail app to `support@maayaapp.com`, shows the address to copy, and says plainly that nothing is sent until they press send there. It is hidden inside the store apps.
6. **P0.6 The shared link.** The home page now names its own address as the canonical, so a link with campaign tags counts as the home page. It appears only when `SITE_URL` is set, and the live site already has it set because guide pages carry canonicals. The share image loads without cookies (1200 by 630, the Ma'aya logo on purple) and makes no claim. Its alt text is "The Ma'aya logo", which is accurate.

Exact link tested (live site, before these changes, fresh phone user agent: 200, no redirect):
`https://maayaapp.com/?utm_source=linkedin&utm_medium=organic_social&utm_campaign=cairo_first_visit`

## Calls I made

- **"Free during early launch" is not used.** The app is free with no end date, so no early-launch window is promised. The short free-and-limit note that was drafted for the home screen was removed on 23 December at the founder's request.
- **Wording for review.** All Arabic strings (home and feedback), are my drafting in Egyptian Arabic. They have not been read by a native speaker other than the founder.
- **Feedback by email draft, not a server.** Delivery was not tested against a real inbox; the form was tested only up to the point where it opens the mail link. Nothing was sent.

## Verification

- `npm run lint`: clean. `npm run typecheck`: clean.
- `npm test`: 189 files passed, 2 skipped; 2,717 tests passed, 3 skipped, none failed (final full run). An earlier full run had 34 timeouts under load. Three of those were real (tests that assumed the old first-visit page and an old empty-costs line) and were fixed; the rest passed on rerun.
- `npm run build` (webpack, placeholder settings): passes, and the feedback pages are in the route list.
- `npm run build:native`: passes. The app build contains no feedback link or page (checked: zero mentions in `out/index.html`). I found and fixed a bug here: the footer link was first drawn into the app's prerendered page.
- Browser preview (local dev server, webpack): 390 and 360 wide, English and Arabic, and desktop width in Arabic.
  - No horizontal overflow, and the Arabic pages are right to left.
  - The question box is under the heading, the label is visible, and the feedback form opens in place.
  - Public guide shows all 8 steps with the feedback button after the last one.
  - Tap targets on the feedback page were 30px tall; fixed to 44px after the check but not looked at again in the browser.
- Not done: focus order and contrast checked by eye only (no audit tool); slow-connection and API-failure runs; a signed-in free user and a Plus subscriber walkthrough; a recorded walkthrough; before/after screenshot files (the screenshots were viewed in the session only). The LinkedIn preview itself is untested because it needs the live link.

## Known limitations

- Campaign visits cannot be told apart by the `utm_*` tags: the visit counter strips the query string on purpose, for privacy. Until a decision is made, tally the campaign by hand from the feedback emails ("I know my next step" is the "Yes" answer) and from LinkedIn's own numbers.
- The feedback email depends on the person having a mail app set up. The copyable address is the fallback.
- The "Test" strip seen in the preview is the deliberate non-production marker and does not show on the live site.

## Rollout instructions for the founder

Nothing is live. When you are ready:

1. Review the Arabic.
2. Tell me to commit on `launch-readiness` and I will run the active-sessions check first.
3. Deploy only with your go-ahead: clean export of the commit, `vercel deploy --prod`, then check the home page, the `/feedback` page and `/ar/feedback`, and a guest first visit on a phone.
4. Android picks up the website change the next time the app opens. iPhone build 13 (in Apple's review) does not have these changes and has no updater, so it keeps the old first-visit page. This matters only for people who open the app, not for LinkedIn visitors on the website.

## Rollback

Nothing is deployed, so rollback is deleting the branch. After a deploy, redeploy the previous production deployment (`maaya-n4ypajhwx`) or revert the commits on `launch-readiness`.

## Changed files

Modified: `src/app/globals.css`, `src/app/page.tsx`, `src/components/guide-page.tsx`, `src/components/home-copy.ts`, `src/components/home-screen.tsx`, `src/components/people-panel.tsx`, plus 11 existing tests updated.
New: `src/features/feedback/draft.ts`, `src/components/feedback.tsx`, `src/components/feedback-copy.ts`, `src/components/feedback-page.tsx`, `src/app/feedback/page.web.tsx`, `src/app/ar/feedback/page.web.tsx`, and their tests.
