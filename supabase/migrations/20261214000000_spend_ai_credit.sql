-- On the locked website someone without Plus gets no free AI answer, but a story credit still buys a full one.
-- use_ai_question spends a credit only after the free question of the day, so this spends one directly.
create function public.spend_ai_credit() returns boolean language plpgsql security definer set search_path = public as $$
declare spent integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '28000'; end if;
  update public.ai_credits set balance = balance - 1 where account_id = auth.uid() and balance > 0 returning balance into spent;
  return spent is not null;
end $$;

revoke all on function public.spend_ai_credit() from public, anon, authenticated;
grant execute on function public.spend_ai_credit() to authenticated;
