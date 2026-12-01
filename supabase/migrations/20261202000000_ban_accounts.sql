-- Banning abusive authors.
--
-- A moderator can ban the author of a story or a place. A banned account can still read the app and can
-- still delete its own account (that is its right), but it can no longer write anything: stories, check-ins,
-- ratings, places, confirmations or reports. Both app stores expect a way to act on an abusive person, not
-- only on their content.
--
-- Only moderators can ban or unban, and only moderators can read the list. Nobody else can see that an
-- account is banned, or who is.

create table public.banned_accounts (
  account_id uuid primary key references auth.users (id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  banned_by uuid references auth.users (id) on delete set null,
  banned_at timestamptz not null default now()
);
alter table public.banned_accounts enable row level security;

create function public.is_banned() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.banned_accounts where account_id = auth.uid())
$$;

create policy banned_moderator_select on public.banned_accounts for select to authenticated using (public.is_moderator());
create policy banned_moderator_delete on public.banned_accounts for delete to authenticated using (public.is_moderator());

-- ---------------------------------------------------------------- writes stop for a banned account

drop policy check_ins_own_insert on public.check_ins;
create policy check_ins_own_insert on public.check_ins for insert to authenticated with check (account_id = auth.uid() and not public.is_banned());
drop policy check_ins_own_update on public.check_ins;
create policy check_ins_own_update on public.check_ins for update to authenticated using (account_id = auth.uid()) with check (account_id = auth.uid() and not public.is_banned());

drop policy place_ratings_own_insert on public.place_ratings;
create policy place_ratings_own_insert on public.place_ratings for insert to authenticated with check (account_id = auth.uid() and not public.is_banned());
drop policy place_ratings_own_update on public.place_ratings;
create policy place_ratings_own_update on public.place_ratings for update to authenticated using (account_id = auth.uid()) with check (account_id = auth.uid() and not public.is_banned());

drop policy user_places_own_insert on public.user_places;
create policy user_places_own_insert on public.user_places for insert to authenticated with check (account_id = auth.uid() and status = 'pending' and not public.is_banned());

drop policy stories_own_insert on public.stories;
create policy stories_own_insert on public.stories for insert to authenticated with check (account_id = auth.uid() and status = 'held' and not public.is_banned());

drop policy reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid() and not public.is_banned());

-- Confirming a place is a write too.
create or replace function public.confirm_place(target uuid) returns void language plpgsql security definer set search_path = public as $$
declare
  owner uuid;
  current_status text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  if public.is_banned() then raise exception 'This account cannot add to Ma''aya' using errcode = '42501'; end if;
  select account_id, status into owner, current_status from public.user_places where id = target;
  if not found or current_status = 'rejected' then raise exception 'No such place' using errcode = 'P0002'; end if;
  if owner = auth.uid() then raise exception 'You cannot confirm your own place' using errcode = 'P0001'; end if;
  insert into public.place_confirmations (place_id, account_id) values (target, auth.uid()) on conflict do nothing;
end $$;

-- ---------------------------------------------------------------- the moderator's tool

-- Ban whoever wrote a story or added a place. With remove_content, everything that account wrote and has not
-- already been rejected is rejected too (stories and places). Without it, only what is still waiting is.
-- A moderator cannot be banned, and a repeat ban changes nothing.
create function public.ban_author(target_type text, target_id uuid, why text default '', remove_content boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare
  author uuid;
begin
  if not public.is_moderator() then raise exception 'Moderators only' using errcode = '42501'; end if;
  if target_type = 'story' then select account_id into author from public.stories where id = target_id;
  elsif target_type = 'place' then select account_id into author from public.user_places where id = target_id;
  else raise exception 'Unknown target' using errcode = '22023';
  end if;
  if author is null then raise exception 'No such item' using errcode = 'P0002'; end if;
  if exists (select 1 from public.moderators where account_id = author) then raise exception 'A moderator cannot be banned' using errcode = '42501'; end if;

  insert into public.banned_accounts (account_id, reason, banned_by) values (author, left(coalesce(why, ''), 300), auth.uid()) on conflict do nothing;

  update public.stories
     set status = 'rejected', moderator_note = 'Author banned', reviewed_by = auth.uid(), reviewed_at = now()
   where account_id = author and (status = 'held' or (remove_content and status = 'published'));
  update public.user_places set status = 'rejected'
   where account_id = author and (status = 'pending' or (remove_content and status = 'visible'));
end $$;

-- ---------------------------------------------------------------- privileges

revoke all on function public.is_banned() from public, anon, authenticated;
revoke all on function public.ban_author(text, uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.confirm_place(uuid) from public, anon, authenticated;

grant execute on function public.is_banned() to authenticated;
grant execute on function public.ban_author(text, uuid, text, boolean) to authenticated;
grant execute on function public.confirm_place(uuid) to authenticated;
grant select, delete on public.banned_accounts to authenticated;
