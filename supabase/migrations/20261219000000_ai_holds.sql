-- A free question or a story credit is held while the answer is written, and kept only if one is delivered.
-- Nothing about the question is stored: a random id the app made, which kind was held, and when.
--
-- People may ask for a hold on their own account. Only the server may say how it ended: someone who could release
-- their own holds would have free answers without end.

create table public.ai_holds (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users (id) on delete cascade,
  request_id uuid not null,
  kind text not null check (kind in ('free', 'credit')),
  day date not null,
  status text not null default 'held' check (status in ('held', 'delivered', 'released')),
  replayed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (account_id, request_id)
);
alter table public.ai_holds enable row level security;
revoke all on public.ai_holds from public, anon, authenticated;

create function public.give_back_ai_hold(h public.ai_holds) returns void language plpgsql security definer set search_path = public as $$
begin
  if h.kind = 'free' then
    update public.ai_usage set questions = greatest(questions - 1, 0) where account_id = h.account_id and day = h.day;
  elsif not exists (select 1 from public.banned_accounts where account_id = h.account_id) then
    insert into public.ai_credits (account_id, balance) values (h.account_id, 1)
    on conflict (account_id) do update set balance = public.ai_credits.balance + 1;
  end if;
  update public.ai_holds set status = 'released' where id = h.id;
end $$;

-- access: 'plus', 'free', 'credit' and 'limit' as before. 'running': this request is already being answered.
-- 'replay': it was already paid for and delivered, and the app is asking again, so it costs nothing, once.
create function public.hold_ai_question(p_free integer, p_request uuid) returns table (access text, hold uuid)
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); today date := (now() at time zone 'Africa/Cairo')::date; old public.ai_holds; used integer; spent integer; taken text; new_id uuid;
begin
  if me is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  if exists (select 1 from public.plus_access where account_id = me and ends_at > now()) then return query select 'plus'::text, null::uuid; return; end if;
  perform pg_advisory_xact_lock(hashtextextended('ai-hold:' || me::text, 0));

  -- A server that stopped half way never said how it ended. After five minutes it did not deliver.
  for old in select * from public.ai_holds where account_id = me and status = 'held' and created_at < now() - interval '5 minutes' loop
    perform public.give_back_ai_hold(old);
  end loop;
  delete from public.ai_holds where account_id = me and status <> 'held' and created_at < now() - interval '1 day';

  select * into old from public.ai_holds where account_id = me and request_id = p_request;
  if found then
    if old.status = 'held' then return query select 'running'::text, null::uuid; return; end if;
    if old.status = 'delivered' and not old.replayed and old.created_at > now() - interval '10 minutes' then
      update public.ai_holds set replayed = true where id = old.id;
      return query select 'replay'::text, null::uuid; return;
    end if;
    delete from public.ai_holds where id = old.id;
  end if;

  if p_free >= 1 then
    insert into public.ai_usage (account_id, day, questions) values (me, today, 1)
    on conflict (account_id, day) do update set questions = public.ai_usage.questions + 1
    where public.ai_usage.questions < p_free
    returning questions into used;
    if used is not null then taken := 'free'; end if;
  end if;
  if taken is null then
    update public.ai_credits set balance = balance - 1 where account_id = me and balance > 0 returning balance into spent;
    if spent is null then return query select 'limit'::text, null::uuid; return; end if;
    taken := 'credit';
  end if;

  insert into public.ai_holds (account_id, request_id, kind, day) values (me, p_request, taken, today) returning id into new_id;
  return query select taken, new_id;
end $$;

create function public.settle_ai_question(p_hold uuid, p_delivered boolean) returns boolean language plpgsql security definer set search_path = public as $$
declare h public.ai_holds;
begin
  select * into h from public.ai_holds where id = p_hold and status = 'held' for update;
  if not found then return false; end if;
  if p_delivered then update public.ai_holds set status = 'delivered' where id = h.id;
  else perform public.give_back_ai_hold(h);
  end if;
  return true;
end $$;

revoke all on function public.give_back_ai_hold(public.ai_holds) from public, anon, authenticated;
revoke all on function public.hold_ai_question(integer, uuid) from public, anon, authenticated;
revoke all on function public.settle_ai_question(uuid, boolean) from public, anon, authenticated;
grant execute on function public.hold_ai_question(integer, uuid) to authenticated;
grant execute on function public.settle_ai_question(uuid, boolean) to service_role;
