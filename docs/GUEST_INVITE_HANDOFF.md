# Optional account invitation: hand-over (25 Dec 2026)

Branch `guest-invite-sign-in`, cut from `origin/feat/store-build` at `78221c5`. On 25 Dec the founder asked for it to be deployed with the invitation on: the switch line is in `.env.production`. No Supabase or Vercel setting was changed, no real account created, no real email sent, no migration run.

## What changed, in plain words

**Sign-in fixes (always on, no switch).**

1. Signing in no longer sends anything a guest wrote. Before: a guest wrote a step check-in with a note, signed in with an email code, and the app posted it to `check_ins` by itself (seen in a real browser against a mock server). Now a check-in carries `by` (the account that wrote it while signed in). The sync sends only check-ins where `by` equals the signed-in account. A guest draft, or one written by another account on the same device, stays on the device and shows "Written before you signed in. It stays on this device until you send it" with a **Send it** button.
2. A prompt to sign in (Share, offices, places, Ask) remembers the screen it came from. After sign-in the person lands there, not on the account screen. The note is the screen name plus, for sharing, a service id from our own list. It lives 30 minutes in this tab's session storage, is validated against the list of screens and services, and is cleared when used or when the person leaves the sign-in screen.
3. The code step: a wrong or old code now says it may have expired and a **Send a new code** button sits next to the box. An offline phone is told so instead of "could not send". Inside Facebook, Instagram and LinkedIn the "email sent" message says to type the code, because the link opens in another browser that does not have the checklist.
4. The sign-in title reads "Sign in or create a free account" / «سجّل دخولك أو اعمل حساب مجاني».

**The invitation (one switch).** `NEXT_PUBLIC_MAAYA_SHARE_INVITE=1`. Off in code like every switch in `src/shared/switches.ts`; turned on for production by one line in `.env.production`.

- Where: My journeys, below the checklist, once a guest has at least one ticked step. One automatic placement only. The public guide pages are static and have no checklist, so they get no card (the existing "free account" card there is about AI questions and is unchanged).
- Shows at most once per browser session. "Maybe later" hides it for seven days (a date in `localStorage`; memory if storage is blocked). Never for a signed-in person, never where accounts are off. It does not move the page, take focus or announce itself.
- "Share my experience" opens a short explanation inside the card. Only the button in the explanation goes to sign-in. After sign-in the story form opens for the same service, empty, with a note and **Cancel and go back to the guide**. Nothing is sent until the person reviews and chooses "Submit for moderation" (the existing story flow, unchanged: one send, moderator reads it first, anonymous unless they choose a first name).
- It uses the story path, not check-ins, because the story flow was already explicit and working.
- Wording is the brief's, in English and Egyptian Arabic. The bottom bar already has a tab named "Share my experience" that opens the form directly: that stays, and is the always-available explicit route.

## Counters

Same mechanism as screen counts (Vercel Web Analytics, production only, no cookies, no user trail). Fixed names counted under `/event/`: `step-ticked` (first tick of a visit), `invite-shown`, `invite-opened`, `invite-dismissed`, `sign-in-started`, `sign-in-done`, `sign-in-failed-email`, `sign-in-failed-code`, `sign-in-failed-provider`, `story-sent`. Names not on the list are refused. No service, step, email, code or error text is sent. The privacy policy sentence about the counter was extended in English and Arabic. Because they are counted as page paths, Vercel's "visitors" for each path is a per-day approximation, not a person count.

Not countable from the browser, so read from the database (read-only, in the Supabase SQL editor, Cairo time):

```sql
-- newly confirmed accounts in the window (excludes people signing back in)
select count(*) from auth.users
where email_confirmed_at >= '2026-12-26 00:00+02' and email_confirmed_at < '2026-12-29 00:00+02';
-- stories the server accepted (held = waiting for a moderator, published = live)
select status, count(*) from public.stories
where created_at >= '2026-12-26 00:00+02' and created_at < '2026-12-29 00:00+02' group by status;
```

Exclude your own test accounts by hand. Use the same start and end for the Vercel numbers.

## Release verdict

- **Sign-in and check-in fixes: ship.** They are the safer behaviour and have unit, flow and real-browser (mock backend) tests.
- **Invitation: ship behind its switch, after two things I could not do here:** (1) send one real email code to your own address on a Vercel preview and complete sign-in once, including from inside Instagram or LinkedIn on a phone; (2) confirm the Supabase redirect list is unchanged (it is: the redirect is still `https://maayaapp.com/`).
- Not verified: real phones, real Safari, the real Facebook/LinkedIn in-app browsers (only user-agent strings were tested), real email delivery, the Apple and Google buttons. Check-ins saved before this change by a signed-in person have no `by`, so each shows **Send it** once.

## Preview

```powershell
$env:NEXT_PUBLIC_MAAYA_SHARE_INVITE = '1'
npx next dev --webpack -p 3010
```

Open `http://localhost:3010/#journeys` (needs the Supabase URL and anon key in `.env.local`; without them accounts are off and no card shows). Start a checklist, tick one step: the card appears.

## Turn on, turn off

- On (done 25 Dec): `NEXT_PUBLIC_MAAYA_SHARE_INVITE=1` in `.env.production`, and `'SHARE_INVITE'` in the list in `src/features/legal/legal.test.ts` (that test pins the file's exact lines).
- Off: delete that line (and the test entry), then deploy. The sign-in and check-in fixes stay. Nothing in the database depends on it.
- Full rollback: revert the branch's merge commit.

## Differences between the branch base and the deployed site

Checked 25 Dec 08:53 UTC by fetching maayaapp.com: the live bundles contain the 24 Dec guide-account card, the 23 Dec feedback card and Arabic "إنت مين", and the 24 Dec "Home help" map kinds, so the live site matches the `feat/store-build` tip (`78221c5`, 25 Dec 09:25) up to at most the last Android-version commit. All six 17 Dec switches are on live (`.env.production`).

## 60-second demo

1. (0:00) Phone, Arabic, maayaapp.com. Open a guide from My journeys, tick one step. "Nothing asks me to sign in."
2. (0:10) The card «جرّبت تخلّص الورق ده قبل كده؟» appears under the list. Tap «مش دلوقتي»: it goes, the list stays.
3. (0:20) New private tab (card is back), tap «احكي تجربتي»: the explanation. "It tells me what happens next and sends nothing."
4. (0:30) Tap «سجّل دخولك أو اعمل حساب مجاني»: «ارجع للدليل» is the first button. Enter your own email, type the code.
5. (0:45) You land on the story form for the same service: "Nothing is sent before Submit." Tap Cancel: back on the checklist, tick still there.

## Fill-in evidence summary

"From [start] to [end] Cairo time, we recorded [X] `step-ticked` guide actions and [Y] newly confirmed accounts. Guests can use the core product without registering. We tested an optional invitation to share an experience. It appeared [A] times (`invite-shown`) and received [B] taps (`invite-opened`); [C] chose Maybe later. [D] started sign-in and [E] finished; [F] stories reached the server. In [N] observed sessions, [finding]. Our next experiment is [decision]."

Interaction rate = B ÷ A (numerator and denominator both stated; if A is 0, say unavailable). Do not divide accounts by screen views. Four days is early evidence. Keep your own demo taps out of the figures: use a Vercel preview URL (the counter runs only in production), or subtract them by hand.

Before the interview: observe five willing people on a real task, without prompting them to sign up. Ask what they did, whether they saw the card, and what would make an account worth it. Record themes without names.
