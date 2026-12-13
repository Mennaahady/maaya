-- Promo codes: a code gives a number of days of Plus, to a set number of accounts, once each.
-- The codes themselves are added by hand in the dashboard and are never written in this repository, which is public:
--   insert into public.promo_codes (code, days, max_uses) values ('YOURCODE', 7, 15);

create table public.promo_codes (
  -- Kept in capitals; what a person types is matched without regard to case or spaces around it.
  code text primary key check (code ~ '^[A-Z0-9-]{4,32}$'),
  days integer not null check (days between 1 and 366),
  max_uses integer not null check (max_uses > 0),
  uses integer not null default 0,
  ends_on date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.promo_redemptions (
  code text not null references public.promo_codes (code) on delete cascade,
  account_id uuid not null references auth.users (id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key (code, account_id)
);

-- Nobody reads or writes these directly: with no policies, only the function below and the owner can.
alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;
revoke all on public.promo_codes, public.promo_redemptions from anon, authenticated;

-- 'ok', 'used-up', 'already', 'invalid' or 'signed-out'. The code's row is locked, so the last place goes to one person.
create function public.redeem_promo(p_code text) returns text language plpgsql security definer set search_path = public as $$
declare person uuid := auth.uid(); promo public.promo_codes;
begin
  if person is null then return 'signed-out'; end if;
  select * into promo from public.promo_codes where code = upper(btrim(p_code)) for update;
  if not found or not promo.active or (promo.ends_on is not null and promo.ends_on < (now() at time zone 'Africa/Cairo')::date) then return 'invalid'; end if;
  if exists (select 1 from public.promo_redemptions where code = promo.code and account_id = person) then return 'already'; end if;
  if promo.uses >= promo.max_uses then return 'used-up'; end if;
  insert into public.promo_redemptions (code, account_id) values (promo.code, person);
  update public.promo_codes set uses = uses + 1 where code = promo.code;
  insert into public.plus_access (account_id, ends_at) values (person, now() + make_interval(days => promo.days))
  on conflict (account_id) do update set ends_at = greatest(public.plus_access.ends_at, now()) + make_interval(days => promo.days);
  return 'ok';
end;
$$;

revoke all on function public.redeem_promo(text) from public, anon;
grant execute on function public.redeem_promo(text) to authenticated;
