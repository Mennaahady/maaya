-- Plus bought inside the iPhone and Android apps, through Apple and Google Play.
-- The server checks each purchase with the store first (see src/lib/plus/store), then calls grant_store_pass.
-- One store transaction gives time once: the table below remembers every transaction it has seen, so a replay
-- (the app sending it twice, a restore, someone copying it) changes nothing.
-- Only the server (service role) reads or writes here. Nobody else has any access.

create table public.store_transactions (
  store text not null check (store in ('apple', 'google')),
  -- Apple: the transaction id. Google: the order id (GPA.xxxx-xxxx-xxxx-xxxxx), which is also what Play Console shows.
  transaction_id text not null check (length(transaction_id) between 1 and 200),
  -- Google only: what the Play Developer API and its refund messages are asked about.
  purchase_token text check (length(purchase_token) <= 1000),
  -- Kept after an account is deleted, without the account, because it is a sales record.
  account_id uuid references auth.users (id) on delete set null,
  product_id text not null check (length(product_id) between 1 and 200),
  pass text not null check (pass in ('month', 'year')),
  -- A test purchase (Apple sandbox or TestFlight, Google licence tester). It gives time like any other, but is told apart.
  is_test boolean not null default false,
  status text not null default 'granted' check (status in ('granted', 'refunded')),
  created_at timestamptz not null default now(),
  refunded_at timestamptz,
  primary key (store, transaction_id)
);

create index store_transactions_token on public.store_transactions (purchase_token) where purchase_token is not null;
create index store_transactions_account on public.store_transactions (account_id);

alter table public.store_transactions enable row level security;
revoke all on public.store_transactions from public, anon, authenticated;
grant select on public.store_transactions to service_role;

-- 'granted' the first time. 'already' when the same account sends the same transaction again. 'refunded' when it was
-- refunded before: no time comes back. 'other-account' when another account already used it. 'no-account' when the account is gone.
create function public.grant_store_pass(p_store text, p_transaction text, p_account uuid, p_product text, p_pass text, p_token text, p_test boolean)
returns text language plpgsql security definer set search_path = public as $$
declare existing public.store_transactions; step interval;
begin
  if p_pass not in ('month', 'year') or p_store not in ('apple', 'google') then return 'invalid'; end if;
  if p_account is null or not exists (select 1 from auth.users where id = p_account) then return 'no-account'; end if;
  insert into public.store_transactions (store, transaction_id, purchase_token, account_id, product_id, pass, is_test)
  values (p_store, p_transaction, p_token, p_account, p_product, p_pass, coalesce(p_test, false))
  on conflict (store, transaction_id) do nothing;
  if not found then
    select * into existing from public.store_transactions where store = p_store and transaction_id = p_transaction;
    if existing.account_id is distinct from p_account then return 'other-account'; end if;
    return case existing.status when 'refunded' then 'refunded' else 'already' end;
  end if;
  step := case p_pass when 'month' then interval '1 month' else interval '1 year' end;
  insert into public.plus_access (account_id, ends_at) values (p_account, now() + step)
  on conflict (account_id) do update set ends_at = greatest(public.plus_access.ends_at, now()) + step;
  return 'granted';
end $$;

-- A refund from the store takes back the time that transaction gave. True the first time, false when there is nothing to take back.
create function public.refund_store_pass(p_store text, p_transaction text)
returns boolean language plpgsql security definer set search_path = public as $$
declare t public.store_transactions; step interval;
begin
  select * into t from public.store_transactions where store = p_store and transaction_id = p_transaction for update;
  if not found or t.status <> 'granted' then return false; end if;
  step := case t.pass when 'month' then interval '1 month' else interval '1 year' end;
  update public.store_transactions set status = 'refunded', refunded_at = now() where store = t.store and transaction_id = t.transaction_id;
  if t.account_id is not null then update public.plus_access set ends_at = ends_at - step where account_id = t.account_id; end if;
  return true;
end $$;

revoke all on function public.grant_store_pass(text, text, uuid, text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.refund_store_pass(text, text) from public, anon, authenticated;
grant execute on function public.grant_store_pass(text, text, uuid, text, text, text, boolean) to service_role;
grant execute on function public.refund_store_pass(text, text) to service_role;

-- The moderator's list of who has Plus: someone who bought in an app is paid too, not only someone who paid on the website.
create or replace function public.list_plus_people()
returns table (account_id uuid, name text, email text, ends_at timestamptz, paid boolean, code text)
language sql stable security definer set search_path = public as $$
  select a.account_id,
         coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
         u.email::text,
         a.ends_at,
         exists (select 1 from public.plus_orders o where o.account_id = a.account_id and o.status = 'paid')
           or exists (select 1 from public.store_transactions s where s.account_id = a.account_id and s.status = 'granted' and not s.is_test),
         (select r.code from public.promo_redemptions r where r.account_id = a.account_id order by r.redeemed_at desc limit 1)
  from public.plus_access a
  join auth.users u on u.id = a.account_id
  where public.is_moderator() and a.ends_at > now()
  order by a.ends_at desc
  limit 200
$$;
