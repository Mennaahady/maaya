-- Office reports: signed-in people say how a visit to a Cairo passports office went (wait, extra papers,
-- outcome, an optional short note). Everyone sees a 14-day summary per office, but only for offices that at
-- least 2 different accounts reported, and a note only after a moderator publishes it.
--
-- "Today" is the Cairo date. Egypt observes summer time and the database runs in UTC, so the plain date function would
-- be a day behind for the first hours of a Cairo day.

create table public.office_reports (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  office_id text not null check (office_id in (
    'abbasiya', 'heliopolis', 'bouth', 'qubba', 'rod-el-farag', 'may-15',
    'amireya', 'dar-el-salam', 'madinaty', 'new-cairo', 'city-stars', 'maxim-mall')),
  -- A day, never a time of day. The range is enforced by the trigger below.
  visit_day date not null,
  wait text not null check (wait in ('under-30', '30-60', '1-2h', 'over-2h')),
  extra_papers boolean not null,
  outcome text not null check (outcome in ('done', 'partly', 'sent-away')),
  note text check (note is null or (char_length(note) <= 200 and not public.contains_personal_details(note))),
  -- null: no note. held: waiting for a moderator. published: shown. rejected: hidden. Set by the trigger, not by people.
  note_status text check (note_status in ('held', 'published', 'rejected')),
  created_at timestamptz not null default now(),
  -- One report per account, office and day.
  unique (account_id, office_id, visit_day),
  -- A status only makes sense when there is a note.
  check (note_status is null or note is not null)
);

-- A check constraint must be immutable, and "today" is not, so the day range lives in a trigger. It raises the
-- its own error code (22008) so the app can tell a refused day from a refused note (23514).
-- It also limits one account to one report per office per 7 days (23505, shown as "already sent"),
-- and decides the note status: people cannot choose it, a note always starts held.
create function public.office_report_before_insert() returns trigger language plpgsql set search_path = public as $$
begin
  if new.visit_day is null
     or new.visit_day not between (now() at time zone 'Africa/Cairo')::date - 6 and (now() at time zone 'Africa/Cairo')::date then
    raise exception 'The visit day must be today or in the last 6 days' using errcode = '22008';
  end if;
  if exists (select 1 from public.office_reports r
             where r.account_id = new.account_id and r.office_id = new.office_id and abs(r.visit_day - new.visit_day) <= 6) then
    raise exception 'You already reported this office in the last 7 days' using errcode = '23505';
  end if;
  if new.note is null or btrim(new.note) = '' then
    new.note := null;
    new.note_status := null;
  else
    new.note_status := 'held';
  end if;
  return new;
end $$;
create trigger office_reports_before_insert before insert on public.office_reports
  for each row execute function public.office_report_before_insert();

-- ---------------------------------------------------------------- row level security

alter table public.office_reports enable row level security;

-- A person writes reports as themselves (not banned), reads their own, and cannot change or delete them.
-- A moderator reads all of them and is the only one who can update, and only note_status (see grants).
create policy office_reports_own_insert on public.office_reports for insert to authenticated
  with check (account_id = auth.uid() and not public.is_banned());
create policy office_reports_own_select on public.office_reports for select to authenticated
  using (account_id = auth.uid() or public.is_moderator());
create policy office_reports_moderate on public.office_reports for update to authenticated
  using (public.is_moderator()) with check (public.is_moderator());

-- ---------------------------------------------------------------- public view (no account ids)
-- Views run as their owner, so they read past row level security. This one returns visits from today and the
-- 13 days before, and only for offices that at least 2 different established accounts (eligible_accounts) reported
-- in that window. A note is also hidden once 3 established people report it and no moderator has resolved them.
-- count(distinct) cannot be a window function, so it is counted per office in a grouped subquery and joined back.

create view public.office_reports_public as
select r.id, r.office_id, r.visit_day, r.wait, r.extra_papers, r.outcome,
       case when r.note_status = 'published'
                 and (select count(distinct x.reporter_id) from public.reports x join public.eligible_accounts e on e.id = x.reporter_id
                      where x.target_type = 'office-note' and x.target_id = r.id::text and x.resolved_at is null) < 3
            then r.note end as note
from public.office_reports r
join (
  select o.office_id, count(distinct o.account_id) as reporters
  from public.office_reports o
  join public.eligible_accounts e on e.id = o.account_id
  where o.visit_day >= (now() at time zone 'Africa/Cairo')::date - 13
  group by o.office_id
) busy on busy.office_id = r.office_id
where r.visit_day >= (now() at time zone 'Africa/Cairo')::date - 13
  and busy.reporters >= 2;

-- ---------------------------------------------------------------- reports about a note

-- People can report a published office note like any other content.
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in ('story', 'place', 'ai-answer', 'listing', 'office-note'));

-- ---------------------------------------------------------------- privileges

revoke all on public.office_reports from anon, authenticated;
grant select, insert on public.office_reports to authenticated;
-- Only the note status can be updated, and the policy lets only moderators do it.
grant update (note_status) on public.office_reports to authenticated;

revoke all on public.office_reports_public from anon, authenticated;
grant select on public.office_reports_public to anon, authenticated;
