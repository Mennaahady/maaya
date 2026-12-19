# Office reports for Cairo passports offices (design)

Approved by the founder on 15 December 2026 ("Sounds right, run with it").

## Why

A first-hand, dated report of what happened at a named passports office this week is something no advisor, government
site or general AI can copy. It is the first piece of the "what people say" moat, started small: Cairo passports
offices only.

## What

- On each passports service (getting a passport, replacing one, which office serves your area, movements certificate,
  nationality services), a signed-in person can tell us about a visit in a few taps: office (from the fixed list of
  Cairo offices and desks), day (today, yesterday, earlier this week), wait (under 30 minutes, 30 to 60 minutes, 1 to 2
  hours, over 2 hours), whether they were asked for extra papers (yes or no), and how it ended (done, partly, sent away).
- An optional short note on what extra papers were asked for. The note is shown only after a moderator approves it.
- "At the offices lately": one line per office for the last 14 days, newest first, for example
  "Abbasiya · 3 reports this week · usually 1 to 2 hours · 1 of 3 asked for extra papers". Labelled as what people
  said, not official information.

## Rules

- Choices publish immediately; there is no free text in them, so nothing personal can leak.
- An office is shown only once 2 different people reported it in the window. One person cannot make a line appear.
- One report per account per office per day. A report can be flagged with the existing report button flow.
- The note is moderated like stories, and never shown before approval.
- Nothing says "verified" or "official". Dates are the visit day, never more precise than the day.
- Works in English and Egyptian Arabic, right to left, like the rest of the app.

## Non-goals

- Other offices (traffic units, civil registry, notary) and other governorates: later, once this proves useful.
- Live queue numbers, times of day, photos, ratings of staff.
- Paying credits for a report (stories keep their credits; reports are too quick to pay).

## Approaches

1. Publish choices at once, moderate only the note (picked): useful the same day, little moderation load, nothing
   personal in what publishes unreviewed.
2. Moderate every report: safer, but reports show hours or days late and add load to the founder.
3. Fold into stories: no new table, but stories are monthly and long; a queue report would be buried and late.

## Constraints

- Needs one Supabase migration that the founder runs in the SQL editor before the deploy.
- Without a backend (the store apps' offline mode, tests), the section shows nothing and the form asks to sign in.
- The office list comes from the passport-offices-cairo service steps; ids stay stable.

## Left to the builder

Exact table and function names, the aggregation done in SQL or in the client, component placement within the
service view, and copy wording within the house style (plain, Egyptian Arabic, no claims).
