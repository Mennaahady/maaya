-- Story credits: a check you can run on the live database. Nothing is saved.
--
-- Paste all of it into the Supabase SQL editor and run it. It makes a pretend account and three pretend
-- stories, publishes them, spends two questions, then stops on purpose with an "error" that carries the
-- result. The error rolls everything back, so no account, story or credit is left behind.
--
-- Expected result:
--   after 1 published story: 10
--   after 3 published stories: 20 (the third pays 0, the weekly limit is 2)
--   paid per story: {10,10,0}
--   first question: free
--   second question: credit
--   balance after spending: 19

do $$
declare
  a uuid := gen_random_uuid();
  s uuid;
  after_one integer; after_three integer; first_q text; second_q text; left_over integer; paid integer[];
begin
  insert into auth.users (id) values (a);

  insert into public.stories (account_id, goal, institution, area, month, steps, outcome)
    values (a, 'check one', 'check', 'check', '2026-12', 'check', 'done') returning id into s;
  update public.stories set status = 'published' where id = s;
  select balance into after_one from public.ai_credits where account_id = a;

  insert into public.stories (account_id, goal, institution, area, month, steps, outcome)
    values (a, 'check two', 'check', 'check', '2026-12', 'check', 'done') returning id into s;
  update public.stories set status = 'published' where id = s;
  insert into public.stories (account_id, goal, institution, area, month, steps, outcome)
    values (a, 'check three', 'check', 'check', '2026-12', 'check', 'done') returning id into s;
  update public.stories set status = 'published' where id = s;
  select balance into after_three from public.ai_credits where account_id = a;
  select array_agg(credits order by credits desc) into paid from public.story_rewards where account_id = a;

  -- Ask as that person.
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', a)::text, true);
  first_q := public.use_ai_question(1);
  second_q := public.use_ai_question(1);
  select balance into left_over from public.ai_credits where account_id = a;

  raise exception E'CHECK RESULT (rolled back, nothing saved)\nafter 1 published story: %\nafter 3 published stories: %\npaid per story: %\nfirst question: %\nsecond question: %\nbalance after spending: %',
    after_one, after_three, paid, first_q, second_q, left_over;
end $$;
