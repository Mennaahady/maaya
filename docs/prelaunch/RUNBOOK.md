# Office reports and source review: runbook

| Role | Name |
|---|---|
| Owner (moderation and source review) | **to be assigned** |
| Backup | **to be assigned** |

Keep public contributions off until both names are filled in. The office guides and the personal checklist do not need a moderator and can ship without one.

## Turning the new features on

The code leaves every switch off. On 17 December 2026 the owner asked for all of them on, so `.env.production` sets them, and the website, the app update and both store builds read that file. They are read **when the app is built**, so a change needs a new web deploy (the store apps then pick it up as an over-the-air update).

| Setting (value `1`) | What it turns on | Needs first |
|---|---|---|
| `NEXT_PUBLIC_MAAYA_RECENT_REPORTS` | service and paper fields, preview, taking a report back, repeated-paper notices, "Right now" | migrations `20261220000000` and `20261221000000` |
| `NEXT_PUBLIC_MAAYA_TAILORED_JOURNEYS` | questions that tailor a checklist, several saved journeys | nothing |
| `NEXT_PUBLIC_MAAYA_EXPIRY_REMINDERS` | "Remind me before expiry" | nothing |
| `NEXT_PUBLIC_MAAYA_COMPANION_MEMORY` | "What Ma'aya remembers" and the next-step card | nothing |
| `NEXT_PUBLIC_MAAYA_ALERTS_ANDROID`, `NEXT_PUBLIC_MAAYA_ALERTS_IOS` | phone notifications for expiry reminders | a test on a real phone of that kind |

Run the database migrations before the switch, in file-name order. The migrations only add; they never remove a table or an older column.

To turn a feature off, delete its line in `.env.production` and deploy again. Do not drop its tables: reports, journeys and reminders stay where they are.

## Moderation

Open `/moderate`.

1. **Office notes.** Publish only what the writer saw themself, with no names of staff or other people, no document numbers and no accusations. Otherwise remove it. The wait and outcome count either way.
2. **Reports from readers.** Resolve every one. A note reported by 3 established accounts is hidden until you do.
3. **A visit that is wrong or abusive** (the numbers, not the note): ban the account that sent it, and everything it sent stops counting at once. In the Supabase SQL editor:
   `insert into public.banned_accounts (account_id, reason) select account_id, 'abuse of office reports' from public.office_reports where id = '<report id>';`
4. **A correction.** The writer takes their report back on the office screen and sends a new one. If they ask by email, delete the row: `delete from public.office_reports where id = '<report id>';`
5. **A removal request from an office or a person** named in a note: remove the note first, then read the request.

### Escalation

| What you see | Do this | Within |
|---|---|---|
| A personal detail, a named employee, or a threat is public | Remove the note, ban if deliberate | the same day |
| Many reports for one office in a short time, all alike | Turn off `NEXT_PUBLIC_MAAYA_RECENT_REPORTS`, then look at the accounts | the same day |
| A claim of a crime or a bribe | Do not publish. Tell the owner | 2 days |
| A safety emergency in a note or message | Do not publish. The app already shows emergency numbers in Ask | at once |

## "Papers to check against the source"

Two or more visitors said the same kind of paper was asked for. This is not an instruction yet.

1. Read the responsible authority's page or call the office. Write down the date and what was said.
2. If the authority confirms it: change the guide in `src/knowledge/procedures/`, with the source, its check date and review-by date. With tailored journeys or companion memory on, a saved checklist that holds a step whose English wording changed asks its owner to look again by itself.
3. If not: change nothing. The notice leaves the app on its own 14 days after the visits.

A visitor's words never change an official instruction and are never given to the AI as instructions.

## Source review

```powershell
npm run sources:check
```

It writes `data/source-reviews/<date>.md` when a page changed or could not be read. A page that could not be read is an error: it says nothing about the page. Read each changed page yourself, edit the guide if needed, then run `npm run sources:check -- --accept`. The check never edits a guide or moves a review date. The steps for renewing a date are in `docs/OPERATIONS.md`, "Source review".

## Office worksheet

`docs/prelaunch/office-evidence.csv` lists what is known and not known about each office. To record a finding, fill in `evidence` (an official web address, or `staff:` and a note reference), `observedOn`, `checkedOn`, `reviewBy`, `reviewer` and `status`, then run:

```powershell
npm run offices:check
```

Leave a row as `awaiting` with an empty claim until a person has checked it.
