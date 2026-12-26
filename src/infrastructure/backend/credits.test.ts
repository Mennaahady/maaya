// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Story credits, proven in a real Postgres (PGlite) with the real migrations. Same harness as rules.test.ts:
 * Supabase's own `auth` pieces are faked, and each call runs as the role Supabase would use.
 */

const MIGRATIONS = join(process.cwd(), 'supabase', 'migrations');
let db: PGlite;

const FAKE_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin;
  create schema auth;
  create table auth.users (id uuid primary key, created_at timestamptz not null default now(), email_confirmed_at timestamptz, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
`;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(FAKE_SUPABASE);
  for (const file of readdirSync(MIGRATIONS).filter(name => name.endsWith('.sql')).sort()) await db.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
}, 60000);

afterAll(async () => { await db.close(); });

let counter = 0;
const newId = () => `00000000-0000-4000-9000-${String(++counter).padStart(12, '0')}`;
async function newUser(): Promise<string> {
  const id = newId();
  await db.query('insert into auth.users (id, created_at, email_confirmed_at) values ($1, now() - interval \'3 days\', now())', [id]);
  return id;
}
async function newModerator(): Promise<string> {
  const id = await newUser();
  await db.query('insert into public.moderators (account_id) values ($1)', [id]);
  return id;
}
async function as<T>(person: string | null, run: () => Promise<T>): Promise<T> {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [person ?? '']);
  await db.exec(person ? 'set role authenticated' : 'set role anon');
  try { return await run(); } finally { await db.exec('reset role'); }
}
const rows = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const fails = async (run: () => Promise<unknown>) => { let message = ''; try { await run(); } catch (error) { message = String((error as Error).message); } return message; };

/** A held story, written straight into the table (the daily story limit and the form are not what is tested here). */
async function heldStory(account: string): Promise<string> {
  return (await rows<{ id: string }>("insert into public.stories (account_id, goal, institution, area, month, steps, outcome) values ($1, 'Goal', 'Inst', 'Area', '2026-11', 'Steps', 'done') returning id", [account]))[0].id;
}
const setStatus = (id: string, status: string) => db.query('update public.stories set status = $2 where id = $1', [id, status]);
/** A story the moderator publishes. */
async function published(account: string): Promise<string> {
  const id = await heldStory(account);
  await setStatus(id, 'published');
  return id;
}
const credits = (person: string) => as(person, async () => (await rows<{ my_ai_credits: number }>('select public.my_ai_credits()'))[0].my_ai_credits);
const use = (person: string | null, free = 1) => as(person, async () => (await rows<{ use_ai_question: string }>('select public.use_ai_question($1)', [free]))[0].use_ai_question);
const setBalance = (account: string, balance: number) => db.query('insert into public.ai_credits (account_id, balance) values ($1, $2) on conflict (account_id) do update set balance = $2', [account, balance]);

describe('Story credits', () => {
  it('starts with 10 per story, a cap of 50 and 2 rewarded stories a week', async () => {
    expect(await rows('select per_story, balance_cap, per_week from public.reward_settings')).toEqual([{ per_story: 10, balance_cap: 50, per_week: 2 }]);
  });

  it('pays 10 when a moderator publishes a story', async () => {
    const a = await newUser();
    expect(await credits(a)).toBe(0);
    await published(a);
    expect(await credits(a)).toBe(10);
  });

  it('pays nothing while a story is held or when it is rejected', async () => {
    const a = await newUser();
    const id = await heldStory(a);
    expect(await credits(a)).toBe(0);
    await setStatus(id, 'rejected');
    expect(await credits(a)).toBe(0);
  });

  it('pays a story only once, however often its status changes', async () => {
    const a = await newUser();
    const id = await published(a);
    await setStatus(id, 'held');
    await setStatus(id, 'published');
    await setStatus(id, 'rejected');
    await setStatus(id, 'published');
    expect(await credits(a)).toBe(10);
    expect(await rows('select 1 from public.story_rewards where story_id = $1', [id])).toHaveLength(1);
  });

  it('pays two stories a week and nothing for the third', async () => {
    const a = await newUser();
    await published(a);
    await published(a);
    expect(await credits(a)).toBe(20);
    const third = await published(a);
    expect(await credits(a)).toBe(20);
    expect(await rows('select credits from public.story_rewards where story_id = $1', [third])).toEqual([{ credits: 0 }]);
  });

  it('pays again once the week has passed', async () => {
    const a = await newUser();
    await published(a);
    await published(a);
    await db.query("update public.story_rewards set granted_at = now() - interval '8 days' where account_id = $1", [a]);
    await published(a);
    expect(await credits(a)).toBe(30);
  });

  it('still counts a story the author deleted when it checks the weekly limit', async () => {
    const a = await newUser();
    const first = await published(a);
    await published(a);
    await db.query('delete from public.stories where id = $1', [first]);
    await published(a);
    expect(await credits(a)).toBe(20);
  });

  it('never lets the balance pass the cap, and a full balance does not use up a weekly slot', async () => {
    const a = await newUser();
    await setBalance(a, 45);
    await published(a);
    expect(await credits(a)).toBe(50);
    await published(a);
    expect(await credits(a)).toBe(50);
    await setBalance(a, 0);
    await published(a);
    expect(await credits(a)).toBe(10);
  });

  it('pays a moderator nothing for their own story', async () => {
    const mod = await newModerator();
    await published(mod);
    expect(await credits(mod)).toBe(0);
  });

  it('pays a banned account nothing, and a ban takes away what it had', async () => {
    const a = await newUser();
    await published(a);
    expect(await credits(a)).toBe(10);
    await db.query("insert into public.banned_accounts (account_id, reason) values ($1, 'abuse')", [a]);
    expect(await credits(a)).toBe(0);
    await published(a);
    expect(await credits(a)).toBe(0);
  });

  it('uses the settings table, so the numbers can change without a migration', async () => {
    const a = await newUser();
    await db.query('update public.reward_settings set per_story = 4');
    try {
      await published(a);
      expect(await credits(a)).toBe(4);
    } finally { await db.query('update public.reward_settings set per_story = 10'); }
  });

  it('keeps no story text in the record of a payout', async () => {
    const a = await newUser();
    await published(a);
    const columns = (await rows<{ column_name: string }>("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'story_rewards'")).map(row => row.column_name).sort();
    expect(columns).toEqual(['account_id', 'credits', 'granted_at', 'story_id']);
  });
});

describe('Spending story credits', () => {
  it('uses the free question first, then a credit, then stops', async () => {
    const a = await newUser();
    await setBalance(a, 2);
    expect(await use(a)).toBe('free');
    expect(await use(a)).toBe('credit');
    expect(await credits(a)).toBe(1);
    expect(await use(a)).toBe('credit');
    expect(await use(a)).toBe('limit');
    expect(await credits(a)).toBe(0);
  });

  it('answers limit as before for someone with no credit', async () => {
    const a = await newUser();
    expect(await use(a)).toBe('free');
    expect(await use(a)).toBe('limit');
  });

  it('lets credit pay when the free allowance is 0', async () => {
    const a = await newUser();
    await setBalance(a, 1);
    expect(await use(a, 0)).toBe('credit');
    expect(await use(a, 0)).toBe('limit');
  });

  it('does not spend credit while Plus lasts', async () => {
    const a = await newUser();
    await setBalance(a, 3);
    await db.query("insert into public.plus_access (account_id, ends_at) values ($1, now() + interval '1 month')", [a]);
    for (let i = 0; i < 4; i += 1) expect(await use(a)).toBe('plus');
    expect(await credits(a)).toBe(3);
  });

  it('refuses a signed-out caller', async () => {
    expect(await fails(() => use(null))).toMatch(/permission denied|Sign in first/i);
  });

  it('cannot hold a negative balance', async () => {
    const a = await newUser();
    expect(await fails(() => db.query('insert into public.ai_credits (account_id, balance) values ($1, -1)', [a]))).toMatch(/check constraint/i);
  });
});

describe('Who can see or change story credits', () => {
  it('keeps the tables closed to the app', async () => {
    const a = await newUser();
    for (const table of ['ai_credits', 'story_rewards', 'reward_settings']) {
      expect(await fails(() => as(a, () => db.query(`select * from public.${table}`)))).toMatch(/permission denied/i);
      expect(await fails(() => as(a, () => db.query(`delete from public.${table}`)))).toMatch(/permission denied/i);
    }
    expect(await fails(() => as(a, () => db.query('insert into public.ai_credits (account_id, balance) values ($1, 500)', [a])))).toMatch(/permission denied/i);
    expect(await fails(() => as(a, () => db.query('update public.reward_settings set per_story = 1000')))).toMatch(/permission denied/i);
  });

  it('lets a person see only their own balance, and not a visitor', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await setBalance(a, 7);
    expect(await credits(a)).toBe(7);
    expect(await credits(b)).toBe(0);
    expect(await fails(() => as(null, () => db.query('select public.my_ai_credits()')))).toMatch(/permission denied/i);
  });

  it('does not let an author publish their own story for a reward', async () => {
    const a = await newUser();
    const id = await heldStory(a);
    await as(a, () => db.query("update public.stories set status = 'published' where id = $1", [id]));
    expect(await rows('select status from public.stories where id = $1', [id])).toEqual([{ status: 'held' }]);
    expect(await credits(a)).toBe(0);
  });

  it('lets a moderator publish a story, which pays its author', async () => {
    const [mod, a] = [await newModerator(), await newUser()];
    const id = await heldStory(a);
    await as(mod, () => db.query("update public.stories set status = 'published', reviewed_by = $2, reviewed_at = now() where id = $1", [id, mod]));
    expect(await credits(a)).toBe(10);
  });
});
