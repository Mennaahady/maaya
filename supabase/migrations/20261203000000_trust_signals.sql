-- Making fake accounts and an unattended moderation queue less damaging, and a shared rate limit.
--
-- 1. Only established accounts count. A confirmation, rating, check-in or report counts toward a public
--    total only if its account has a confirmed email and is at least 2 days old. A burst of fresh sign-ups
--    cannot push a place past 3 confirmations or a step past 5 people. Nothing is hidden from the account
--    itself: its own rows still work, they just do not count yet.
-- 2. Content that several established people report is hidden at once, before a moderator reads it. If 3 or
--    more different established accounts have an unresolved report on a published story or a visible place,
--    it drops out of the public views until a moderator resolves the reports. This keeps harm down when
--    the one moderator is away. Resolving the reports (or taking the content down) ends the hold.
-- 3. A person cannot confirm more than 30 places a day.
-- 4. A rate limit the website's server routes can share across servers, in place of a counter in one
--    server's memory.

-- ---------------------------------------------------------------- established accounts

-- The accounts whose actions count. Read through the other views, never directly by the app.
create view public.eligible_accounts as
select id from auth.users
where email_confirmed_at is not null and created_at <= now() - interval '2 days';

revoke all on public.eligible_accounts from public, anon, authenticated;

-- ---------------------------------------------------------------- totals count only established accounts

create or replace view public.check_ins_public as
select id, procedure_id, step_id, stance, cost, institution, area, updated_at as at
from (
  select c.*, count(*) over (partition by c.procedure_id, c.step_id) as n
  from public.check_ins c
  join public.eligible_accounts e on e.id = c.account_id
) grouped
where n >= 5;

create or replace view public.place_ratings_public as
select id, place_id, stars, updated_at as at
from (
  select r.*, count(*) over (partition by r.place_id) as n
  from public.place_ratings r
  join public.eligible_accounts e on e.id = r.account_id
) grouped
where n >= 5;

-- ---------------------------------------------------------------- reports hold content before a moderator reads it

-- Written inline in each view (not as a function): a function called from a view runs with the caller's
-- privileges, so it would have to be callable by everyone, which would let anyone ask how many reports an item has.

create or replace view public.stories_public as
select id, procedure_id, goal, institution, area, month, steps, requirements, unexpected, outcome, advice, cost,
       display, case when display = 'first-name' then first_name end as first_name, created_at
from public.stories
where status = 'published'
  and (select count(distinct r.reporter_id) from public.reports r join public.eligible_accounts e on e.id = r.reporter_id
       where r.target_type = 'story' and r.target_id = stories.id::text and r.resolved_at is null) < 3;

create or replace view public.places_public as
select p.id, p.kind, p.name, p.lat, p.lng, p.status,
       (select count(*) from public.place_confirmations c join public.eligible_accounts e on e.id = c.account_id where c.place_id = p.id) as confirmations
from public.user_places p
where p.status <> 'rejected'
  and (select count(distinct r.reporter_id) from public.reports r join public.eligible_accounts e on e.id = r.reporter_id
       where r.target_type = 'place' and r.target_id = p.id::text and r.resolved_at is null) < 3
  and (p.status = 'visible' or (select count(*) from public.place_confirmations c join public.eligible_accounts e on e.id = c.account_id where c.place_id = p.id) >= 3);

create or replace view public.places_pending as
select p.id, p.kind, p.name, p.lat, p.lng, p.status,
       (select count(*) from public.place_confirmations c join public.eligible_accounts e on e.id = c.account_id where c.place_id = p.id) as confirmations
from public.user_places p
where p.status = 'pending'
  and (select count(distinct r.reporter_id) from public.reports r join public.eligible_accounts e on e.id = r.reporter_id
       where r.target_type = 'place' and r.target_id = p.id::text and r.resolved_at is null) < 3
  and (select count(*) from public.place_confirmations c join public.eligible_accounts e on e.id = c.account_id where c.place_id = p.id) < 3;

-- ---------------------------------------------------------------- a cap on confirmations

create or replace function public.confirm_place(target uuid) returns void language plpgsql security definer set search_path = public as $$
declare
  owner uuid;
  current_status text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  if public.is_banned() then raise exception 'This account cannot add to Ma''aya' using errcode = '42501'; end if;
  if (select count(*) from public.place_confirmations where account_id = auth.uid() and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Too many confirmations today' using errcode = 'P0001';
  end if;
  select account_id, status into owner, current_status from public.user_places where id = target;
  if not found or current_status = 'rejected' then raise exception 'No such place' using errcode = 'P0002'; end if;
  if owner = auth.uid() then raise exception 'You cannot confirm your own place' using errcode = 'P0001'; end if;
  insert into public.place_confirmations (place_id, account_id) values (target, auth.uid()) on conflict do nothing;
end $$;
revoke all on function public.confirm_place(uuid) from public, anon, authenticated;
grant execute on function public.confirm_place(uuid) to authenticated;

-- ---------------------------------------------------------------- a rate limit shared by every server

-- The website's routes call this with a bucket name that only the server can produce (a keyed hash of the
-- caller), so nobody else can use up another caller's allowance or the daily cap. Rows are pruned as they age.
create table public.rate_limit_hits (
  bucket text not null,
  at timestamptz not null default now()
);
create index rate_limit_hits_bucket_at on public.rate_limit_hits (bucket, at);
alter table public.rate_limit_hits enable row level security;

create function public.hit_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  used integer;
begin
  if p_bucket is null or char_length(p_bucket) not between 1 and 120 or p_limit not between 1 and 100000 or p_window_seconds not between 1 and 86400 then
    raise exception 'Bad limit' using errcode = '22023';
  end if;
  delete from public.rate_limit_hits where bucket = p_bucket and at < now() - make_interval(secs => p_window_seconds);
  select count(*) into used from public.rate_limit_hits where bucket = p_bucket;
  if used >= p_limit then return false; end if;
  insert into public.rate_limit_hits (bucket) values (p_bucket);
  -- Now and then, drop anything old from every bucket.
  if random() < 0.01 then delete from public.rate_limit_hits where at < now() - interval '2 days'; end if;
  return true;
end $$;
revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to anon, authenticated;
revoke all on public.rate_limit_hits from public, anon, authenticated;
