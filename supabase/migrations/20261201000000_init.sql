-- Ma'aya backend, first migration.
--
-- Rules this file keeps:
--  * Row Level Security is on for every table. A person reads and writes only their own rows.
--  * What the public sees comes through views that leave out account ids, and only for groups of
--    at least 5 different people (the same bar the app uses).
--  * One account counts once per step, per place: unique constraints, not app code.
--  * Personal details (emails, long numbers) are refused by the database, not only by the app.
--  * Deleting an account deletes everything that account wrote (on delete cascade from auth.users).
--
-- Supabase provides the `auth` schema, `auth.users`, `auth.uid()` and the `anon` and `authenticated`
-- roles. The test harness fakes them; this file never creates them.

-- ---------------------------------------------------------------- helpers

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- True when the text holds an email address or a run of 9 or more digits (Latin or Arabic-Indic,
-- with spaces or dashes between them): an ID, phone or card number.
create function public.contains_personal_details(value text) returns boolean language sql immutable as $$
  select coalesce(
    value ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
    or value ~ '([0-9٠-٩][ -]?){9,}',
    false)
$$;

-- ---------------------------------------------------------------- people

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  audience text check (audience in ('egyptian', 'tourist', 'expat')),
  created_at timestamptz not null default now()
);

-- Moderators are added by hand in the Supabase dashboard (service role). No policy lets an app user read this.
create table public.moderators (
  account_id uuid primary key references auth.users (id) on delete cascade
);

create function public.is_moderator() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.moderators where account_id = auth.uid())
$$;

-- ---------------------------------------------------------------- step check-ins (agreement and costs)

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  procedure_id text not null check (char_length(procedure_id) between 1 and 80),
  step_id text not null check (char_length(step_id) between 1 and 80),
  stance text not null check (stance in ('same', 'different')),
  -- The note is private. It is never in a public view.
  note text not null default '' check (char_length(note) <= 280 and not public.contains_personal_details(note)),
  cost numeric(9, 2) check (cost >= 0 and cost <= 1000000),
  institution text not null default 'unspecified' check (char_length(institution) <= 120),
  area text not null default 'unspecified' check (char_length(area) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (account_id, procedure_id, step_id)
);
create trigger check_ins_touch before update on public.check_ins for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- place ratings (stars from people)

create table public.place_ratings (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  place_id text not null check (char_length(place_id) between 1 and 80),
  stars smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (account_id, place_id)
);
create trigger place_ratings_touch before update on public.place_ratings for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- places people add, and confirmations

create table public.user_places (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('fawry', 'copy', 'bank', 'office', 'supermarket')),
  name text check (char_length(name) <= 60 and not public.contains_personal_details(name)),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  -- pending: shown to signed-in people as unconfirmed. visible: a moderator approved it. rejected: hidden.
  status text not null default 'pending' check (status in ('pending', 'visible', 'rejected')),
  created_at timestamptz not null default now()
);
create index user_places_position on public.user_places (lat, lng);

-- Someone who is not the owner says "this place is real". Written only through confirm_place().
create table public.place_confirmations (
  place_id uuid not null references public.user_places (id) on delete cascade,
  account_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (place_id, account_id)
);

-- At most 20 new places per account per day, so one account cannot flood the map.
create function public.limit_new_places() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.user_places where account_id = new.account_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Too many places added today' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger user_places_limit before insert on public.user_places for each row execute function public.limit_new_places();

-- ---------------------------------------------------------------- stories

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  procedure_id text check (char_length(procedure_id) <= 80),
  goal text not null check (char_length(goal) between 1 and 300 and not public.contains_personal_details(goal)),
  institution text not null check (char_length(institution) between 1 and 200 and not public.contains_personal_details(institution)),
  area text not null check (char_length(area) between 1 and 200 and not public.contains_personal_details(area)),
  month text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  steps text not null check (char_length(steps) between 1 and 3000 and not public.contains_personal_details(steps)),
  requirements text not null default '' check (char_length(requirements) <= 2000 and not public.contains_personal_details(requirements)),
  unexpected text not null default '' check (char_length(unexpected) <= 2000 and not public.contains_personal_details(unexpected)),
  outcome text not null check (outcome in ('done', 'partly', 'open', 'gave-up')),
  advice text not null default '' check (char_length(advice) <= 2000 and not public.contains_personal_details(advice)),
  cost numeric(9, 2) check (cost >= 0 and cost <= 1000000),
  display text not null default 'anonymous' check (display in ('anonymous', 'first-name')),
  first_name text check (char_length(first_name) <= 30 and not public.contains_personal_details(first_name)),
  -- held: waiting for a moderator. published: shown to everyone. rejected: hidden.
  status text not null default 'held' check (status in ('held', 'published', 'rejected')),
  moderator_note text check (char_length(moderator_note) <= 500),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index stories_published on public.stories (procedure_id, created_at desc) where status = 'published';

-- At most 5 stories per account per day.
create function public.limit_new_stories() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.stories where account_id = new.account_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Too many stories today' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger stories_limit before insert on public.stories for each row execute function public.limit_new_stories();

-- ---------------------------------------------------------------- reports of bad content

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('story', 'place', 'ai-answer')),
  target_id text not null check (char_length(target_id) between 1 and 200),
  reason text not null check (reason in ('inaccurate', 'private-info', 'abuse', 'spam', 'other')),
  detail text not null default '' check (char_length(detail) <= 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (reporter_id, target_type, target_id)
);

-- ---------------------------------------------------------------- row level security

alter table public.profiles enable row level security;
alter table public.moderators enable row level security;
alter table public.check_ins enable row level security;
alter table public.place_ratings enable row level security;
alter table public.user_places enable row level security;
alter table public.place_confirmations enable row level security;
alter table public.stories enable row level security;
alter table public.reports enable row level security;

create policy profiles_own_select on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_own_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy check_ins_own_select on public.check_ins for select to authenticated using (account_id = auth.uid());
create policy check_ins_own_insert on public.check_ins for insert to authenticated with check (account_id = auth.uid());
create policy check_ins_own_update on public.check_ins for update to authenticated using (account_id = auth.uid()) with check (account_id = auth.uid());
create policy check_ins_own_delete on public.check_ins for delete to authenticated using (account_id = auth.uid());

create policy place_ratings_own_select on public.place_ratings for select to authenticated using (account_id = auth.uid());
create policy place_ratings_own_insert on public.place_ratings for insert to authenticated with check (account_id = auth.uid());
create policy place_ratings_own_update on public.place_ratings for update to authenticated using (account_id = auth.uid()) with check (account_id = auth.uid());
create policy place_ratings_own_delete on public.place_ratings for delete to authenticated using (account_id = auth.uid());

-- A person always sees and may remove their own places. Everyone else reads through the views below.
create policy user_places_own_select on public.user_places for select to authenticated using (account_id = auth.uid() or public.is_moderator());
create policy user_places_own_insert on public.user_places for insert to authenticated with check (account_id = auth.uid() and status = 'pending');
create policy user_places_own_delete on public.user_places for delete to authenticated using (account_id = auth.uid());
create policy user_places_moderate on public.user_places for update to authenticated using (public.is_moderator()) with check (public.is_moderator());

-- No policies on place_confirmations: it is written only by confirm_place() and read only through views.

-- A person writes stories held for review, reads their own, and may delete them. Only a moderator changes status.
create policy stories_own_select on public.stories for select to authenticated using (account_id = auth.uid() or public.is_moderator());
create policy stories_own_insert on public.stories for insert to authenticated with check (account_id = auth.uid() and status = 'held');
create policy stories_own_delete on public.stories for delete to authenticated using (account_id = auth.uid());
create policy stories_moderate on public.stories for update to authenticated using (public.is_moderator()) with check (public.is_moderator());

create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy reports_moderator_select on public.reports for select to authenticated using (public.is_moderator());
create policy reports_moderator_update on public.reports for update to authenticated using (public.is_moderator()) with check (public.is_moderator());

-- ---------------------------------------------------------------- public views (no account ids)
-- Views run as their owner, so they read past row level security. Each one decides exactly what is shown.

-- Only steps that at least 5 different people have checked. One row per account is guaranteed by the unique key.
create view public.check_ins_public as
select id, procedure_id, step_id, stance, cost, institution, area, updated_at as at
from (select c.*, count(*) over (partition by procedure_id, step_id) as n from public.check_ins c) grouped
where n >= 5;

create view public.place_ratings_public as
select id, place_id, stars, updated_at as at
from (select r.*, count(*) over (partition by place_id) as n from public.place_ratings r) grouped
where n >= 5;

create view public.stories_public as
select id, procedure_id, goal, institution, area, month, steps, requirements, unexpected, outcome, advice, cost,
       display, case when display = 'first-name' then first_name end as first_name, created_at
from public.stories
where status = 'published';

-- Places everyone sees: approved by a moderator, or confirmed by 3 other people. Rejected ones never.
create view public.places_public as
select p.id, p.kind, p.name, p.lat, p.lng, p.status,
       (select count(*) from public.place_confirmations c where c.place_id = p.id) as confirmations
from public.user_places p
where p.status <> 'rejected'
  and (p.status = 'visible' or (select count(*) from public.place_confirmations c where c.place_id = p.id) >= 3);

-- Places only signed-in people see, so they can confirm them. Pending, not yet confirmed enough.
create view public.places_pending as
select p.id, p.kind, p.name, p.lat, p.lng, p.status,
       (select count(*) from public.place_confirmations c where c.place_id = p.id) as confirmations
from public.user_places p
where p.status = 'pending' and (select count(*) from public.place_confirmations c where c.place_id = p.id) < 3;

-- ---------------------------------------------------------------- functions

-- Say a place someone else added is real. Not your own place, not a rejected one, once per person.
create function public.confirm_place(target uuid) returns void language plpgsql security definer set search_path = public as $$
declare
  owner uuid;
  current_status text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  select account_id, status into owner, current_status from public.user_places where id = target;
  if not found or current_status = 'rejected' then raise exception 'No such place' using errcode = 'P0002'; end if;
  if owner = auth.uid() then raise exception 'You cannot confirm your own place' using errcode = 'P0001'; end if;
  insert into public.place_confirmations (place_id, account_id) values (target, auth.uid()) on conflict do nothing;
end $$;

-- Delete the signed-in person's account and, by cascade, everything they wrote: profile, check-ins,
-- ratings, places, confirmations, stories (published ones too) and reports.
create function public.delete_my_account() returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- ---------------------------------------------------------------- privileges
-- Start from nothing, then give exactly what the policies above expect.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.check_ins to authenticated;
grant select, insert, update, delete on public.place_ratings to authenticated;
grant select, insert, update, delete on public.user_places to authenticated;
grant select, insert, update, delete on public.stories to authenticated;
grant select, insert, update on public.reports to authenticated;

grant select on public.check_ins_public, public.place_ratings_public, public.stories_public, public.places_public to anon, authenticated;
grant select on public.places_pending to authenticated;

grant execute on function public.confirm_place(uuid) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.is_moderator() to authenticated;
-- Check constraints run as the person writing the row, so they need to be able to call this.
grant execute on function public.contains_personal_details(text) to authenticated;
