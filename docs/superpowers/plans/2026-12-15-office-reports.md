# Office Reports Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Signed-in people report a visit to a Cairo passports office in a few taps; everyone sees a 14-day summary per office next to the passport services.

**Architecture:** A new Supabase table `office_reports` with a public view that only returns offices at least 2 different accounts reported in the last 14 days, and returns a note only after a moderator publishes it. The app gets two People calls and two Moderation calls, a pure summary function, and one panel component shown on the passports services.

**Tech Stack:** Next.js (this repo's version; read `node_modules/next/dist/docs/` before touching Next APIs), React, TypeScript, Supabase (Postgres, RLS), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-15-office-reports-design.md`

## Global Constraints

- Offices: abbasiya, heliopolis, bouth, qubba, rod-el-farag, may-15, amireya, dar-el-salam, madinaty, new-cairo, city-stars, maxim-mall. The first ten are step ids of the `passport-offices-cairo` service; the two desks come from its `malls` step.
- Day: today, yesterday, or up to 6 days ago (stored as a date). Never a time of day.
- Wait bands: `under-30`, `30-60`, `1-2h`, `over-2h`. Outcome: `done`, `partly`, `sent-away`.
- Note: optional, at most 200 characters, must pass `public.contains_personal_details` = false, shown only when `note_status = 'published'`.
- Public view window: visits in the last 14 days; an office appears only when 2 or more different accounts reported it in that window.
- One report per account, office and day (`unique (account_id, office_id, visit_day)`).
- Copy: English and Egyptian Arabic, plain, never "verified" or "official"; label says it is what people said.
- Shown on services: passport-new, passport-replacement, passport-offices-cairo, movements-certificate, foreign-nationality-permission, nationality-certificate.

## Review Focus

- A person reports the same office twice the same day: the second insert is refused and the form says it was already sent, not "failed".
- Only one person reported an office: that office does not appear at all (view threshold), including after their second day's report.
- A note with a phone number or email: refused by the check, form says to remove personal details.
- Signed out or no backend (tests, offline app): panel shows the summary area empty state and a sign-in button, never an error.
- Arabic UI: office names, bands and the summary line are Arabic, numbers use the app's Arabic numeral formatting, layout right to left.

---

### Task 1: Offices and the summary

**Files:**
- Create: `src/lib/office-reports/offices.ts`
- Create: `src/lib/office-reports/summary.ts`
- Test: `src/lib/office-reports/offices.test.ts`, `src/lib/office-reports/summary.test.ts`

**Interfaces:**
- Produces:
  - `type OfficeId = 'abbasiya' | 'heliopolis' | 'bouth' | 'qubba' | 'rod-el-farag' | 'may-15' | 'amireya' | 'dar-el-salam' | 'madinaty' | 'new-cairo' | 'city-stars' | 'maxim-mall'`
  - `const OFFICES: { id: OfficeId; name: Localized }[]` (names from the service's step text, before the first bracket or colon; desks "City Stars mall desk" / "مندوبية سيتي ستارز", "Maxim mall desk" / "مندوبية ماكسيم مول")
  - `const OFFICE_REPORT_SERVICES: readonly string[]` (the six ids in Global Constraints)
  - `type WaitBand = 'under-30' | '30-60' | '1-2h' | 'over-2h'`, `type VisitOutcome = 'done' | 'partly' | 'sent-away'`
  - `type OfficeReport = { id: string; officeId: OfficeId; visitDay: string /* YYYY-MM-DD */; wait: WaitBand; extraPapers: boolean; outcome: VisitOutcome; note: string | null }`
  - `type OfficeSummary = { officeId: OfficeId; reports: number; thisWeek: number; usualWait: WaitBand; extraAsked: number; latestDay: string; notes: { id: string; note: string; day: string }[] }`
  - `summarizeOffices(reports: OfficeReport[], now: Date): OfficeSummary[]`

- [ ] **Step 1: Write the failing tests**

`offices.test.ts`: `every office except the two desks is a step of passport-offices-cairo` (import `catalog`, find the procedure, assert each of the ten ids is a step id); `has an English and an Arabic name for each office` (non-empty, Arabic matches `/[ء-ي]/`).

`summary.test.ts`, with `now = new Date('2026-12-15T12:00:00Z')`:
- `groups by office, newest office first` — reports for abbasiya (2026-12-14, 2026-12-10) and heliopolis (2026-12-15) give `['heliopolis', 'abbasiya']`.
- `counts this week as the last 7 days` — abbasiya with days 12-14, 12-10, 12-05 gives `reports: 3, thisWeek: 2`.
- `usual wait is the most common band, the longer one on a tie` — bands `1-2h, 1-2h, under-30` give `'1-2h'`; `under-30, over-2h` give `'over-2h'`.
- `counts extra papers asked` — two of three with `extraPapers: true` gives `extraAsked: 2`.
- `drops reports older than 14 days` — a report on 2026-11-30 is not counted.
- `keeps notes, newest first, without empty ones`.

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/lib/office-reports`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `offices.ts` and `summarizeOffices` in `summary.ts`**

Days compare as `YYYY-MM-DD` strings against `now` turned into Cairo dates (UTC+2, no DST in 2026); band order for ties `under-30 < 30-60 < 1-2h < over-2h`.

- [ ] **Step 4: Run them and see them pass**

Run: `npx vitest run src/lib/office-reports`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/office-reports
git commit -m "feat: passports offices and a 14-day summary of visit reports"
```

### Task 2: The database

**Files:**
- Create: `supabase/migrations/20261217000000_office_reports.sql`
- Test: `src/lib/backend/office-reports-sql.test.ts`

**Interfaces:**
- Produces: table `public.office_reports (id uuid pk default gen_random_uuid(), account_id uuid not null default auth.uid() references auth.users on delete cascade, office_id text, visit_day date, wait text, extra_papers boolean not null, outcome text, note text, note_status text check (note_status in ('held','published','rejected')), created_at timestamptz default now())`; view `public.office_reports_public (id, office_id, visit_day, wait, extra_papers, outcome, note)`; reports `target_type` accepts `'office-note'`.

- [ ] **Step 1: Write the failing test** (reads the SQL file as text, like other SQL tests in `src/lib/backend/*.test.ts` such as `rules.test.ts`)

Assertions: the file creates `office_reports` with checks for the 12 office ids, the 4 bands, the 3 outcomes, `visit_day between current_date - 6 and current_date`, `char_length(note) <= 200`, `not public.contains_personal_details(note)`, `unique (account_id, office_id, visit_day)`; enables RLS; has an insert policy with `account_id = auth.uid()` and `note_status` forced to `'held'` when a note is given (trigger or check `(note is null and note_status is null) or note_status = 'held'` on insert); the view filters `visit_day >= current_date - 13`, uses `count(distinct account_id)` over the office in that window `>= 2`, and selects `case when note_status = 'published' then note end as note`; grants select on the view to `anon, authenticated`; moderators (`public.is_moderator()`) may select and update `note_status`; the reports `target_type` check is replaced to include `'office-note'`.

- [ ] **Step 2: Run it and see it fail**

Run: `npx vitest run src/lib/backend/office-reports-sql.test.ts` — Expected: FAIL (file missing).

- [ ] **Step 3: Write the migration**

Postgres disallows `count(distinct) over`; compute the per-office distinct count in a grouped subquery joined back to the window rows. Find the existing reports check constraint name with the init migration (`20261201000000_init.sql`, line 155) and drop and re-add it.

- [ ] **Step 4: Run it and see it pass** — same command, Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261217000000_office_reports.sql src/lib/backend/office-reports-sql.test.ts
git commit -m "feat: office_reports table and its public view"
```

### Task 3: Backend calls

**Files:**
- Modify: `src/lib/backend/people.ts`, `src/lib/backend/moderation.ts`, and the in-memory or test doubles that implement `Backend` (search `listStories(` in `src` for every implementation)
- Test: `src/lib/backend/people.test.ts`, `src/lib/backend/moderation.test.ts`

**Interfaces:**
- Consumes: `OfficeReport`, `OfficeId`, `WaitBand`, `VisitOutcome` (Task 1).
- Produces:
  - `type OfficeReportInput = { officeId: OfficeId; visitDay: string; wait: WaitBand; extraPapers: boolean; outcome: VisitOutcome; note?: string }`
  - People: `submitOfficeReport(input: OfficeReportInput): Promise<Result<void> | { ok: false; reason: 'duplicate' | 'personal-details' }>` — widen `Result`'s failure reasons or return a dedicated union; pick one and use it in Task 4.
  - People: `listOfficeReports(): Promise<Result<OfficeReport[]>>` (reads `office_reports_public`, newest first, limit 300).
  - Moderation: `listHeldOfficeNotes(): Promise<Result<{ id: string; officeId: OfficeId; visitDay: string; note: string }[]>>`, `reviewOfficeNote(id: string, decision: 'published' | 'rejected'): Promise<Result>`.
  - `ReportTarget` gains `'office-note'`.

- [ ] **Step 1: Write the failing tests** with the existing `setup()` helper in `people.test.ts`:
  - `submitOfficeReport sends the row, with note_status held only when there is a note` (insert args: `office_id`, `visit_day`, `wait`, `extra_papers`, `outcome`, `note: null`, `note_status: null`; and with a note `'2 extra photos'`, `note_status: 'held'`).
  - `submitOfficeReport says duplicate on a unique violation` (table error `{ code: '23505' }` → `{ ok: false, reason: 'duplicate' }`).
  - `submitOfficeReport says personal-details on a check violation` (`{ code: '23514' }`).
  - `submitOfficeReport needs a signed-in person` (`userId: null` → `'signed-out'`).
  - `listOfficeReports maps rows` (snake_case to `OfficeReport`, unknown office ids dropped).
  - Moderation: `reviewOfficeNote updates note_status for that id`.
- [ ] **Step 2: Run** `npx vitest run src/lib/backend` — Expected: FAIL.
- [ ] **Step 3: Implement** in the files above, following `submitStory` and `listStories`.
- [ ] **Step 4: Run** the same — Expected: PASS; then `npx tsc --noEmit -p .` — Expected: no errors (every `Backend` double compiles).
- [ ] **Step 5: Commit** `git add src/lib/backend` and `git commit -m "feat: submit and list passports office reports"`.

### Task 4: The panel on the passports services

**Files:**
- Create: `src/components/office-reports-panel.tsx`, `src/components/office-reports-copy.ts`
- Modify: `src/components/home-screen.tsx` (render the panel in the steps view when the shown procedure id is in `OFFICE_REPORT_SERVICES`, after the source block and before `PeoplePanel`), `src/app/globals.css` (panel styles in the house style: ruled rows, no white cards)
- Test: `src/components/office-reports-panel.test.tsx`

**Interfaces:**
- Consumes: Task 1 summary and offices, Task 3 backend calls.
- Produces: `OfficeReportsPanel({ language, backend, signedIn, onSignIn }: { language: Language; backend: Backend | null; signedIn: boolean; onSignIn: () => void })`.

UI: heading "At the passports offices lately" / "في مكاتب الجوازات الفترة دي"; one line per summary: office name · "N reports this week" · "usually <band>" · "X of N asked for extra papers"; published notes under their office; a small "What people said, not official information" line. Below, a "Tell us about your visit" button opening an inline form: office `<select>`, day radios (today, yesterday, earlier this week with a date input limited to the last 6 days), wait radios, extra papers yes/no, outcome radios, optional note (200 chars, hint "No names or numbers"), Send. Empty state: "No reports yet in the last 14 days." Signed out: the button reads "Sign in to tell us about your visit" and calls `onSignIn`.

- [ ] **Step 1: Write the failing tests** (mock backend object with `listOfficeReports` and `submitOfficeReport`):
  - `shows one line per office from the summary, in English and Arabic`.
  - `shows the empty line when there are no reports`.
  - `asks a signed-out person to sign in instead of showing the form`.
  - `sends the chosen office, day, wait, papers and outcome` (assert the `submitOfficeReport` argument).
  - `says it was already sent on duplicate, and asks to remove personal details on personal-details`.
  - `shows nothing broken without a backend` (backend `null`: empty line and sign-in button, no throw).
  - `a published note can be reported` (the note's Report button calls `report({ targetType: 'office-note', targetId: note.id, ... })`, reusing the existing report control used for stories).
  - `is on the passport services and not on others` (render `HomeScreen`, open passport-new steps: heading present; open ration-card-replacement: absent).
  - axe check passes (follow `src/components/a11y.test.tsx`).
- [ ] **Step 2: Run** `npx vitest run src/components/office-reports-panel.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement** the component, copy and placement.
- [ ] **Step 4: Run** the same, then `npx vitest run src/components` — Expected: PASS (rerun any file that timed out alone before calling it a failure).
- [ ] **Step 5: Commit** `git add src/components/office-reports-panel.tsx src/components/office-reports-copy.ts src/components/office-reports-panel.test.tsx src/components/home-screen.tsx src/app/globals.css` and `git commit -m "feat: passports office reports next to the passport services"`.

### Task 5: Notes in the moderation page

**Files:**
- Modify: `src/components/moderation-panel.tsx`
- Test: `src/components/moderation-panel.test.tsx` (or the existing moderation test file)

**Interfaces:**
- Consumes: `listHeldOfficeNotes`, `reviewOfficeNote` (Task 3).

- [ ] **Step 1: Write the failing test** `lists held office notes and publishes or rejects one` (section heading "Office notes", office name and day shown, Publish calls `reviewOfficeNote(id, 'published')`, Reject calls it with `'rejected'`, the row leaves the list).
- [ ] **Step 2: Run** it — Expected: FAIL.
- [ ] **Step 3: Implement** a section `aria-labelledby="mod-office-notes"` beside `mod-stories`, in the same pattern.
- [ ] **Step 4: Run** `npx vitest run src/components/moderation*` — Expected: PASS.
- [ ] **Step 5: Commit** `git add src/components/moderation-panel.tsx <test file>` and `git commit -m "feat: moderators review office report notes"`.

### Task 6: Whole-branch check and hand-off

- [ ] **Step 1:** `npx vitest run` and `npx tsc --noEmit -p .` — Expected: all pass (rerun timed-out files alone).
- [ ] **Step 2:** Preview the worktree (see the memory note "Previewing a worktree"): a passport service shows the panel, English and Arabic, phone width, no console errors besides the known dev-only CSP inline-style noise.
- [ ] **Step 3:** Tell the founder to run `supabase/migrations/20261217000000_office_reports.sql` in the Supabase SQL editor before the deploy; deploy only after they confirm.
