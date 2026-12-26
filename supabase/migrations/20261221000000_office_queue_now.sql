-- "I'm here now": the wait a signed-in person sees at an office at this moment.
--
-- Separate from visit reports, which carry only a day. An old visit is never turned into a current one.
-- The time is the server's, never the phone's. Totals appear only when 2 different established accounts said
-- something in the last 60 minutes, counting each account's latest report once. No account id leaves the database.

create table public.office_queue_now (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  office_id text not null check (office_id in (
    'abbasiya', 'heliopolis', 'bouth', 'qubba', 'rod-el-farag', 'may-15',
    'amireya', 'dar-el-salam', 'madinaty', 'new-cairo', 'city-stars', 'maxim-mall')),
  wait text not null check (wait in ('under-30', '30-60', '1-2h', 'over-2h')),
  created_at timestamptz not null default now()
);
create index office_queue_now_recent on public.office_queue_now (created_at);

create function public.office_queue_before_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  perform pg_advisory_xact_lock(hashtextextended('office-queue:' || new.account_id::text, 0));
  if exists (select 1 from public.office_queue_now q where q.account_id = new.account_id and q.office_id = new.office_id and q.created_at > now() - interval '10 minutes') then
    raise exception 'You already said how this office is in the last 10 minutes' using errcode = '23505';
  end if;
  if (select count(*) from public.office_queue_now q where q.account_id = new.account_id and q.created_at > now() - interval '1 hour') >= 6 then
    raise exception 'Too many in one hour' using errcode = 'P0001';
  end if;
  -- Nothing older than a day is of any use, so it is not kept.
  delete from public.office_queue_now where account_id = new.account_id and created_at < now() - interval '1 day';
  return new;
end $$;
create trigger office_queue_before_insert before insert on public.office_queue_now
  for each row execute function public.office_queue_before_insert();
revoke all on function public.office_queue_before_insert() from public, anon, authenticated;

alter table public.office_queue_now enable row level security;
create policy office_queue_own_insert on public.office_queue_now for insert to authenticated
  with check (account_id = auth.uid() and not public.is_banned());
create policy office_queue_own_select on public.office_queue_now for select to authenticated using (account_id = auth.uid());
create policy office_queue_own_delete on public.office_queue_now for delete to authenticated using (account_id = auth.uid());

revoke all on public.office_queue_now from anon, authenticated;
grant select, delete on public.office_queue_now to authenticated;
grant insert (account_id, office_id, wait) on public.office_queue_now to authenticated;

-- One row for each office and wait band. `office_people` is how many different people counted at that office,
-- `latest_at` the newest of them, and `valid_until` the moment fewer than 2 will be recent enough.
create function public.office_queue_current(p_office text default null)
returns table (office_id text, wait text, people int, office_people int, latest_at timestamptz, valid_until timestamptz)
language sql stable security definer set search_path = public as $$
  with latest as (
    select distinct on (q.account_id, q.office_id) q.account_id, q.office_id, q.wait, q.created_at
    from public.office_queue_now q
    join public.eligible_accounts e on e.id = q.account_id
    where q.created_at > now() - interval '60 minutes'
      and not exists (select 1 from public.banned_accounts b where b.account_id = q.account_id)
      and not exists (select 1 from public.blocked_accounts k where k.blocker_id = auth.uid() and k.blocked_id = q.account_id)
    order by q.account_id, q.office_id, q.created_at desc
  ), busy as (
    select l.office_id, count(*)::int as office_people, max(l.created_at) as latest_at,
           (array_agg(l.created_at order by l.created_at desc))[2] + interval '60 minutes' as valid_until
    from latest l group by l.office_id having count(*) >= 2
  )
  select l.office_id, l.wait, count(*)::int, b.office_people, b.latest_at, b.valid_until
  from latest l join busy b on b.office_id = l.office_id
  where p_office is null or l.office_id = p_office
  group by l.office_id, l.wait, b.office_people, b.latest_at, b.valid_until;
$$;
revoke all on function public.office_queue_current(text) from public;
grant execute on function public.office_queue_current(text) to anon, authenticated;
