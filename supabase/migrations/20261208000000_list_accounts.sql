-- Who has signed up, for the moderator's page. Anyone else who is signed in gets no rows.
create or replace function public.list_accounts()
returns table (account_id uuid, name text, email text, joined_at timestamptz, total bigint)
language sql stable security definer set search_path = public as $$
  select u.id,
         coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
         u.email::text,
         u.created_at,
         count(*) over ()
  from auth.users u
  where public.is_moderator()
  order by u.created_at desc
  limit 200
$$;

revoke all on function public.list_accounts() from public, anon, authenticated;
grant execute on function public.list_accounts() to authenticated;
