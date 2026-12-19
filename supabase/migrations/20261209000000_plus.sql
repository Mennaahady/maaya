-- Ma'aya Plus: passes bought on the website, and the daily free AI question.
-- Only the server (service role) writes orders and passes. People can read nothing here directly:
-- they ask `plus_until()` about themselves.

create table public.plus_orders (
  id uuid primary key default gen_random_uuid(),
  -- Kept after an account is deleted, without the account, because it is a sales record.
  account_id uuid references auth.users (id) on delete set null,
  pass text not null check (pass in ('month', 'year')),
  -- In piastres (1/100 of a pound): 25000 is 250 EGP.
  amount_minor integer not null check (amount_minor > 0),
  currency text not null check (currency = 'EGP'),
  -- review: a payment arrived that did not match the order. Nothing was granted. A person looks at it.
  status text not null default 'created' check (status in ('created', 'paid', 'review', 'refunded')),
  transaction_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table public.plus_access (
  account_id uuid primary key references auth.users (id) on delete cascade,
  ends_at timestamptz not null
);

create table public.ai_usage (
  account_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  questions integer not null default 0,
  primary key (account_id, day)
);

alter table public.plus_orders enable row level security;
alter table public.plus_access enable row level security;
alter table public.ai_usage enable row level security;
revoke all on public.plus_orders, public.plus_access, public.ai_usage from public, anon, authenticated;

-- When the signed-in person's Plus ends, or null when they have none.
create function public.plus_until() returns timestamptz language sql stable security definer set search_path = public as $$
  select ends_at from public.plus_access where account_id = auth.uid() and ends_at > now()
$$;

-- Called by the server before it asks the AI model. 'plus' costs nothing to count. 'free' used one of today's
-- free questions. 'limit' means today's free questions are used. The day turns over at midnight in Cairo.
create function public.use_ai_question(p_free integer) returns text language plpgsql security definer set search_path = public as $$
declare used integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  if exists (select 1 from public.plus_access where account_id = auth.uid() and ends_at > now()) then return 'plus'; end if;
  if p_free < 1 then return 'limit'; end if;
  insert into public.ai_usage (account_id, day, questions)
  values (auth.uid(), (now() at time zone 'Africa/Cairo')::date, 1)
  on conflict (account_id, day) do update set questions = public.ai_usage.questions + 1
  where public.ai_usage.questions < p_free
  returning questions into used;
  return case when used is null then 'limit' else 'free' end;
end $$;

-- A confirmed payment becomes access. Safe to call twice for the same order: the second call changes nothing.
create function public.grant_plus(p_order uuid, p_transaction text) returns boolean language plpgsql security definer set search_path = public as $$
declare o public.plus_orders; step interval;
begin
  select * into o from public.plus_orders where id = p_order for update;
  if not found or o.status not in ('created', 'review') or o.account_id is null then return false; end if;
  step := case o.pass when 'month' then interval '1 month' else interval '1 year' end;
  update public.plus_orders set status = 'paid', transaction_id = p_transaction, paid_at = now() where id = o.id;
  insert into public.plus_access (account_id, ends_at) values (o.account_id, now() + step)
  on conflict (account_id) do update set ends_at = greatest(public.plus_access.ends_at, now()) + step;
  return true;
end $$;

-- A refund takes back the time that order gave.
create function public.refund_plus(p_order uuid) returns boolean language plpgsql security definer set search_path = public as $$
declare o public.plus_orders; step interval;
begin
  select * into o from public.plus_orders where id = p_order for update;
  if not found or o.status <> 'paid' then return false; end if;
  step := case o.pass when 'month' then interval '1 month' else interval '1 year' end;
  update public.plus_orders set status = 'refunded' where id = o.id;
  if o.account_id is not null then update public.plus_access set ends_at = ends_at - step where account_id = o.account_id; end if;
  return true;
end $$;

revoke all on function public.plus_until() from public, anon, authenticated;
revoke all on function public.use_ai_question(integer) from public, anon, authenticated;
revoke all on function public.grant_plus(uuid, text) from public, anon, authenticated;
revoke all on function public.refund_plus(uuid) from public, anon, authenticated;
grant execute on function public.plus_until() to authenticated;
grant execute on function public.use_ai_question(integer) to authenticated;
grant execute on function public.grant_plus(uuid, text) to service_role;
grant execute on function public.refund_plus(uuid) to service_role;
grant select, insert, update on public.plus_orders to service_role;

-- Who paid, for the moderator's page. Anyone else gets no rows. Payments never started (still 'created') are left out.
create function public.list_plus_orders()
returns table (order_id uuid, name text, email text, pass text, amount_minor integer, status text, paid_at timestamptz, ends_at timestamptz, active_now bigint, revenue_minor bigint, total bigint)
language sql stable security definer set search_path = public as $$
  select o.id,
         coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
         u.email::text,
         o.pass, o.amount_minor, o.status, o.paid_at, a.ends_at,
         (select count(*) from public.plus_access where ends_at > now()),
         (select coalesce(sum(amount_minor), 0) from public.plus_orders where status = 'paid'),
         count(*) over ()
  from public.plus_orders o
  left join auth.users u on u.id = o.account_id
  left join public.plus_access a on a.account_id = o.account_id
  where public.is_moderator() and o.status <> 'created'
  order by coalesce(o.paid_at, o.created_at) desc
  limit 200
$$;

revoke all on function public.list_plus_orders() from public, anon, authenticated;
grant execute on function public.list_plus_orders() to authenticated;
