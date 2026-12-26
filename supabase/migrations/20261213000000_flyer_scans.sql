-- Scans of the printed QR codes, counted so Ma'aya knows which shop or group brings people.
-- A row is a code and a day, with a number. Nothing about the person is kept.
--
-- Only the server counts, through `count_flyer_scan()` with the service key. The app cannot read or write
-- any of this. The owner reads `flyer_scans_by_code` in the Supabase dashboard.

create table public.flyer_scans (
  code text not null check (code ~ '^[a-z]{2,10}-[1-9][0-9]?$'),
  -- The day in Cairo time.
  day date not null,
  scans integer not null default 0 check (scans >= 0),
  primary key (code, day)
);

alter table public.flyer_scans enable row level security;
-- No policies: nobody but the owner and the function below touches the rows.
revoke all on public.flyer_scans from public, anon, authenticated;

create function public.count_flyer_scan(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_code is null or p_code !~ '^[a-z]{2,10}-[1-9][0-9]?$' then raise exception 'bad code'; end if;
  insert into public.flyer_scans (code, day, scans)
  values (p_code, (now() at time zone 'Africa/Cairo')::date, 1)
  on conflict (code, day) do update set scans = flyer_scans.scans + 1;
end;
$$;

revoke all on function public.count_flyer_scan(text) from public, anon, authenticated;
grant execute on function public.count_flyer_scan(text) to service_role;

-- One row a code, best first.
create view public.flyer_scans_by_code with (security_invoker = true) as
  select code, sum(scans)::integer as total, max(day) as last_scan
  from public.flyer_scans
  group by code
  order by total desc;

revoke all on public.flyer_scans_by_code from public, anon, authenticated;
