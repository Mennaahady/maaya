-- Partner tap counts: how many times people tapped a partner card's Call button or its logo, which opens the
-- partner's website.
--
-- A partner pays Ma'aya a share of what the customers Ma'aya sends it pay. The order happens at the partner,
-- so the tap is the last step Ma'aya can see. These counts are Ma'aya's own figure to set beside the
-- partner's monthly statement.
--
-- Nothing here is about the person who tapped: no account, no device, no address, no question, no time of
-- day. A row is a partner, a button, where the card was shown and a month, with a number.
--
-- Only the server counts, through `count_partner_tap()` with the service key. The app cannot read or write
-- any of this. The owner reads `partner_taps_by_month` in the Supabase dashboard.

create table public.partner_taps (
  partner_id text not null check (partner_id ~ '^[a-z0-9-]{1,40}$'),
  button text not null check (button in ('call', 'website')),
  -- Where the card was shown: the Partners screen, or under an AI answer.
  place text not null check (place in ('partners', 'answer')),
  -- The first day of the month, in Cairo time.
  month date not null,
  taps integer not null default 0 check (taps >= 0),
  primary key (partner_id, button, place, month)
);

alter table public.partner_taps enable row level security;
-- No policies: nobody but the owner and the function below touches the rows.
revoke all on public.partner_taps from public, anon, authenticated;

-- Adds one tap. The checks repeat the table's, so a bad call fails with a plain message.
create function public.count_partner_tap(p_partner text, p_button text, p_place text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_partner is null or p_partner !~ '^[a-z0-9-]{1,40}$' then raise exception 'bad partner id'; end if;
  if p_button is null or p_button not in ('call', 'website') then raise exception 'bad button'; end if;
  if p_place is null or p_place not in ('partners', 'answer') then raise exception 'bad place'; end if;
  insert into public.partner_taps (partner_id, button, place, month, taps)
  values (p_partner, p_button, p_place, date_trunc('month', now() at time zone 'Africa/Cairo')::date, 1)
  on conflict (partner_id, button, place, month) do update set taps = partner_taps.taps + 1;
end;
$$;

revoke all on function public.count_partner_tap(text, text, text) from public, anon, authenticated;
grant execute on function public.count_partner_tap(text, text, text) to service_role;

-- One row a partner a month: the figure to send the partner. It runs with the reader's rights, so it can never
-- show more than the table itself would.
create view public.partner_taps_by_month with (security_invoker = true) as
  select partner_id, month,
    coalesce(sum(taps) filter (where button = 'call'), 0)::integer as calls,
    coalesce(sum(taps) filter (where button = 'website'), 0)::integer as website,
    sum(taps)::integer as total
  from public.partner_taps
  group by partner_id, month;

revoke all on public.partner_taps_by_month from public, anon, authenticated;
