# Testing on real phones

The automatic tests cover logic, the database rules and screen structure (including an automatic accessibility check on every screen). They cannot check colour contrast, real touch, the phone's permission prompts, the share sheet, notifications or the sign-in return. Do this by hand, on real devices, with the release build from `docs/STORE_BUILD.md`, before you submit.

## Devices

At least: one small, older Android phone (small screen, low memory), one current Android phone, one iPhone, and a tablet if you will list one. Test each in **English** and **Arabic** (the app switches language at the top).

## Run this on every device

Tick each box. Write down anything wrong with the device, version and steps.

**Start-up and layout**
- [ ] The splash shows the mark on cream, then the home screen. No white flash, no wrong name.
- [ ] Nothing is cut off or scrolls sideways at the phone's width, with the system text size at its largest.
- [ ] In Arabic: text is right to left, the arrows and the tab bar mirror, numbers show in Arabic numerals, and the Arabic is readable and natural.
- [ ] The tab bar stays reachable and does not hide the last line of any screen.

**Guidance (works with no connection)**
- [ ] Turn on flight mode. Home, Get help, the sources, My journeys and the legal pages all work. A notice says what needs a connection.
- [ ] Get help: choose each procedure, tick the box, see the steps with the publisher, the date checked and a link. The link opens in the browser.
- [ ] A procedure for another audience says plainly it is not covered, and shows no steps.
- [ ] Share these steps opens the phone's share sheet. The text has only reviewed content, the official link and the date.
- [ ] Save a journey, tick steps, close and reopen the app: it is still there. Clear it: it goes.
- [ ] Set a reminder: the phone asks for notification permission. Refuse once and check the message. Allow, and check the reminder arrives about 2 days later (set the phone clock forward to test). The notification does not name the procedure.

**Places and location**
- [ ] Press Use my location: the phone's own prompt appears. Refuse: the message is clear and the map still works by moving it. Allow: the map centres.
- [ ] Find places here lists places closest first with directions. Directions open the maps app.
- [ ] Turn the connection off and press Find places here: a clear error, not a blank screen.
- [ ] Show Google rating works, says it is from Google and not checked by us, or says it is off.

**Accounts**
- [ ] Email link: request it, open the link on the same phone. The app opens and you are signed in.
- [ ] Sign in with Apple (iPhone, required) and with Google: the browser sheet opens, then returns to the app and closes.
- [ ] Sign out. Sign in again. The audience you chose comes back.
- [ ] Delete my account: both steps, then check the account is gone, the saved journey is cleared, and signing in again makes a new empty account.

**Sharing what you know (signed in)**
- [ ] Check off a step, mark it "different" with a note and a cost. Check the note is not shown anywhere publicly.
- [ ] Send a story. It says a person checks it first. As moderator, publish it at `/moderate`, and see it appear under the procedure and in Explore with no name unless you chose one.
- [ ] Add a place, confirm it with a second account, and see it become confirmed after 3 people.
- [ ] Rate a place. Nothing shows until 5 accounts have rated it.
- [ ] Report a story, a place and an AI answer. The report reaches `/moderate`.

**AI summary**
- [ ] The first time, it asks for permission. Without ticking, nothing is sent. After ticking, it answers with numbered sources.
- [ ] Take the agreement back: the box returns and the answer clears.
- [ ] A question with a phone number is refused with a clear message.
- [ ] A question the sources do not cover says so. It does not guess.
- [ ] Switch it off with `AI_SUMMARY_ENABLED=false`: the app shows the source passages as written.

**Legal**
- [ ] Privacy policy, terms, support and delete-account open from the footer and the account screen, in both languages, and the support address is the real one.

## Accessibility, by hand

- [ ] **Screen reader**: TalkBack on Android and VoiceOver on iPhone. Go through home, get help, share, places and account. Every control has a name, the order makes sense, errors are read out, and the map has a list alternative.
- [ ] **Text size**: set the system text to the largest. Nothing overlaps or disappears.
- [ ] **Colour contrast**: text is readable in bright light. Check muted grey text on cream, white text on the plum hero, and the sun-yellow tab on the ink bar. Use a contrast checker on any you doubt (aim for 4.5 to 1 for body text).
- [ ] **Touch targets**: every button and link is easy to hit with a thumb (about 44 points).
- [ ] **Reduce motion**: with it on, nothing moves that does not need to.
- [ ] **Keyboard** (tablet with a keyboard, or a browser): every control can be reached and used without a mouse, and focus is always visible.

## Before you submit

- [ ] A review account exists in Supabase with sample stories, check-ins and a place, listed in the review notes. A moderator account too, if reviewers need `/moderate`.
- [ ] The review notes explain: how to reach each feature, that every story is read by a person, how to report and ban, and how to delete an account.
- [ ] Screenshots in English and Arabic from a real device.
- [ ] The privacy answers match `docs/STORE_PRIVACY_ANSWERS.md` and the forms' current wording.
- [ ] The legal pages have lost their "draft" notice only because the lawyer signed them off.
