-- Story credits: a story a moderator publishes pays its author banked free AI questions.
--
-- Only a published story pays, so nothing fake or unreviewed earns anything: a person reads each story first.
-- The numbers live in `reward_settings` and can be changed in the SQL editor without a new migration.
-- Nothing here stores what anyone asks or what the agent answers. The record of a payout holds no story text.
--
-- People can read and change none of these tables directly. They ask `my_ai_credits()` about themselves.

-- One row. per_story: credits for each published story. balance_cap: the most a person can bank.
-- per_week: how many stories in 7 days can pay.
create table public.reward_settings (
  id boolean primary key default true check (id),
  per_story integer not null default 10 check (per_story between 0 and 1000),
  balance_cap integer not null default 50 check (balance_cap between 0 and 10000),
  per_week integer not null default 2 check (per_week between 0 and 100)
);
insert into public.reward_settings default values;

create table public.ai_credits (
  account_id uuid primary key references auth.users (id) on delete cascade,
  balance integer not null default 0 check (balance >= 0)
);

-- One row for each story that has been looked at for a reward, even when it paid 0, so a story never pays later.
-- No foreign key to the story: deleting a story must not let its author earn again inside the same week.
create table public.story_rewards (
  story_id uuid primary key,
  account_id uuid not null references auth.users (id) on delete cascade,
  credits integer not null check (credits >= 0),
  granted_at timestamptz not null default now()
);
create index story_rewards_by_account on public.story_rewards (account_id, granted_at desc);

alter table public.reward_settings enable row level security;
alter table public.ai_credits enable row level security;
alter table public.story_rewards enable row level security;
revoke all on public.reward_settings, public.ai_credits, public.story_rewards from public, anon, authenticated;

-- ---------------------------------------------------------------- paying a published story

create function public.grant_story_reward() returns trigger language plpgsql security definer set search_path = public as $$
declare s public.reward_settings; held integer; this_week integer; give integer := 0;
begin
  select * into s from public.reward_settings;
  -- Moderators approve their own content otherwise, and banned accounts earn nothing.
  if exists (select 1 from public.moderators where account_id = new.account_id)
     or exists (select 1 from public.banned_accounts where account_id = new.account_id) then
    return new;
  end if;

  -- Serialise this person's payouts, so two stories published together cannot both slip under the weekly limit.
  perform pg_advisory_xact_lock(hashtextextended(new.account_id::text, 0));

  if exists (select 1 from public.story_rewards where story_id = new.id) then return new; end if;

  select count(*) into this_week from public.story_rewards
   where account_id = new.account_id and credits > 0 and granted_at > now() - interval '7 days';
  if this_week < s.per_week then
    select coalesce(balance, 0) into held from public.ai_credits where account_id = new.account_id;
    give := greatest(least(s.per_story, s.balance_cap - coalesce(held, 0)), 0);
  end if;

  insert into public.story_rewards (story_id, account_id, credits) values (new.id, new.account_id, give);
  if give > 0 then
    insert into public.ai_credits (account_id, balance) values (new.account_id, give)
    on conflict (account_id) do update set balance = public.ai_credits.balance + give;
  end if;
  return new;
end $$;

create trigger stories_reward after update of status on public.stories
  for each row when (new.status = 'published' and old.status is distinct from 'published')
  execute function public.grant_story_reward();

-- A ban takes away what is left.
create function public.clear_credits_on_ban() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.ai_credits where account_id = new.account_id;
  return new;
end $$;
create trigger banned_clears_credits after insert on public.banned_accounts
  for each row execute function public.clear_credits_on_ban();

-- ---------------------------------------------------------------- spending

-- Same as before, with one more answer. 'plus' costs nothing to count. 'free' used one of today's free questions.
-- 'credit' used one banked question after today's free ones ran out. 'limit' means nothing is left.
create or replace function public.use_ai_question(p_free integer) returns text language plpgsql security definer set search_path = public as $$
declare used integer; spent integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  if exists (select 1 from public.plus_access where account_id = auth.uid() and ends_at > now()) then return 'plus'; end if;
  if p_free >= 1 then
    insert into public.ai_usage (account_id, day, questions)
    values (auth.uid(), (now() at time zone 'Africa/Cairo')::date, 1)
    on conflict (account_id, day) do update set questions = public.ai_usage.questions + 1
    where public.ai_usage.questions < p_free
    returning questions into used;
    if used is not null then return 'free'; end if;
  end if;
  update public.ai_credits set balance = balance - 1 where account_id = auth.uid() and balance > 0 returning balance into spent;
  return case when spent is null then 'limit' else 'credit' end;
end $$;

-- How many banked questions the signed-in person has.
create function public.my_ai_credits() returns integer language sql stable security definer set search_path = public as $$
  select coalesce((select balance from public.ai_credits where account_id = auth.uid()), 0)
$$;

revoke all on function public.grant_story_reward() from public, anon, authenticated;
revoke all on function public.clear_credits_on_ban() from public, anon, authenticated;
revoke all on function public.my_ai_credits() from public, anon, authenticated;
revoke all on function public.use_ai_question(integer) from public, anon, authenticated;
grant execute on function public.my_ai_credits() to authenticated;
grant execute on function public.use_ai_question(integer) to authenticated;
