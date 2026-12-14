-- Who has Plus running today, for the moderator's page: the orders list only shows people who paid, so someone
-- with a promo code was counted as active and named nowhere. Anyone who is not a moderator gets no rows.
create function public.list_plus_people()
returns table (account_id uuid, name text, email text, ends_at timestamptz, paid boolean, code text)
language sql stable security definer set search_path = public as $$
  select a.account_id,
         coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
         u.email::text,
         a.ends_at,
         exists (select 1 from public.plus_orders o where o.account_id = a.account_id and o.status = 'paid'),
         (select r.code from public.promo_redemptions r where r.account_id = a.account_id order by r.redeemed_at desc limit 1)
  from public.plus_access a
  join auth.users u on u.id = a.account_id
  where public.is_moderator() and a.ends_at > now()
  order by a.ends_at desc
  limit 200
$$;

revoke all on function public.list_plus_people() from public, anon;
grant execute on function public.list_plus_people() to authenticated;
