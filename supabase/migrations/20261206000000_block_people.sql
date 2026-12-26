-- Blocking a person.
--
-- Anyone signed in can block whoever wrote a story or added a place. From then on, that writing is left out
-- of what the blocker is shown. Nobody else is affected, and nobody is told. Both app stores expect this for
-- anything people post.
--
-- Anonymous writing must stay anonymous, so a block never joins an author's two faces. Blocking an anonymous
-- story (or an added place, which never carries a name) hides that author's anonymous stories and places.
-- Blocking a story signed with a first name hides that author's signed stories only. Otherwise the stories
-- that vanished would tell the blocker who wrote the anonymous ones.
--
-- Check-ins and ratings are only ever shown as totals of 5 or more people, so blocking does not change them.

create table public.blocked_accounts (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  -- true: hides their anonymous stories and added places. false: hides their stories signed with a first name.
  anonymous boolean not null,
  -- What was on the screen when they blocked, so they can recognise it in their list later.
  label text not null check (char_length(label) <= 80),
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id, anonymous),
  check (blocker_id <> blocked_id)
);
-- No policies and no grants: the table holds account ids, so it is read and written only through what is below.
alter table public.blocked_accounts enable row level security;

create view public.my_blocks as
select id, label, created_at from public.blocked_accounts where blocker_id = auth.uid();

create function public.block_author(target_type text, target_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  author uuid;
  hides_anonymous boolean := true;
  shown text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  -- Only something that can be on the screen can be blocked from.
  if target_type = 'story' then
    select s.account_id, not (s.display = 'first-name' and s.first_name is not null), s.goal into author, hides_anonymous, shown
    from public.stories s where s.id = target_id and s.status = 'published';
  elsif target_type = 'place' then
    select p.account_id, coalesce(p.name, p.kind) into author, shown
    from public.user_places p where p.id = target_id and p.status <> 'rejected';
  else raise exception 'Unknown target' using errcode = '22023';
  end if;
  if author is null then raise exception 'No such item' using errcode = 'P0002'; end if;
  if author = auth.uid() then raise exception 'You cannot block yourself' using errcode = 'P0001'; end if;
  insert into public.blocked_accounts (blocker_id, blocked_id, anonymous, label)
  values (auth.uid(), author, hides_anonymous, left(shown, 80))
  on conflict do nothing;
end $$;

create function public.unblock_author(block uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  delete from public.blocked_accounts where id = block and blocker_id = auth.uid();
end $$;

-- ---------------------------------------------------------------- the public views leave out what the viewer blocked
-- Otherwise unchanged from 20261203000000_trust_signals.sql.

create or replace view public.stories_public as
select id, procedure_id, goal, institution, area, month, steps, requirements, unexpected, outcome, advice, cost,
       display, case when display = 'first-name' then first_name end as first_name, created_at
from public.stories
where status = 'published'
  and (select count(distinct r.reporter_id) from public.reports r join public.eligible_accounts e on e.id = r.reporter_id
       where r.target_type = 'story' and r.target_id = stories.id::text and r.resolved_at is null) < 3
  and not exists (select 1 from public.blocked_accounts b
       where b.blocker_id = auth.uid() and b.blocked_id = stories.account_id
         and b.anonymous = not (stories.display = 'first-name' and stories.first_name is not null));

create or replace view public.places_public as
select p.id, p.kind, p.name, p.lat, p.lng, p.status,
       (select count(*) from public.place_confirmations c join public.eligible_accounts e on e.id = c.account_id where c.place_id = p.id) as confirmations
from public.user_places p
where p.status <> 'rejected'
  and (select count(distinct r.reporter_id) from public.reports r join public.eligible_accounts e on e.id = r.reporter_id
       where r.target_type = 'place' and r.target_id = p.id::text and r.resolved_at is null) < 3
  and (p.status = 'visible' or (select count(*) from public.place_confirmations c join public.eligible_accounts e on e.id = c.account_id where c.place_id = p.id) >= 3)
  and not exists (select 1 from public.blocked_accounts b where b.blocker_id = auth.uid() and b.blocked_id = p.account_id and b.anonymous);

create or replace view public.places_pending as
select p.id, p.kind, p.name, p.lat, p.lng, p.status,
       (select count(*) from public.place_confirmations c join public.eligible_accounts e on e.id = c.account_id where c.place_id = p.id) as confirmations
from public.user_places p
where p.status = 'pending'
  and (select count(distinct r.reporter_id) from public.reports r join public.eligible_accounts e on e.id = r.reporter_id
       where r.target_type = 'place' and r.target_id = p.id::text and r.resolved_at is null) < 3
  and (select count(*) from public.place_confirmations c join public.eligible_accounts e on e.id = c.account_id where c.place_id = p.id) < 3
  and not exists (select 1 from public.blocked_accounts b where b.blocker_id = auth.uid() and b.blocked_id = p.account_id and b.anonymous);

-- ---------------------------------------------------------------- privileges

revoke all on public.blocked_accounts from public, anon, authenticated;
revoke all on public.my_blocks from public, anon, authenticated;
revoke all on function public.block_author(text, uuid) from public, anon, authenticated;
revoke all on function public.unblock_author(uuid) from public, anon, authenticated;

grant select on public.my_blocks to authenticated;
grant execute on function public.block_author(text, uuid) to authenticated;
grant execute on function public.unblock_author(uuid) to authenticated;
