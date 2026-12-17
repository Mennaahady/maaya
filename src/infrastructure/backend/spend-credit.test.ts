// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/** Spending one banked question on the locked website, proven with the real migrations. Harness as in credits.test.ts. */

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
async function as<T>(person: string | null, run: () => Promise<T>): Promise<T> {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [person ?? '']);
  await db.exec(person ? 'set role authenticated' : 'set role anon');
  try { return await run(); } finally { await db.exec('reset role'); }
}
const rows = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const fails = async (run: () => Promise<unknown>) => { let message = ''; try { await run(); } catch (error) { message = String((error as Error).message); } return message; };

const spend = (person: string | null) => as(person, async () => (await rows<{ spend_ai_credit: boolean }>('select public.spend_ai_credit()'))[0].spend_ai_credit);
const balance = async (account: string) => (await rows<{ balance: number }>('select balance from public.ai_credits where account_id = $1', [account]))[0]?.balance;

describe('spending a story credit', () => {
  it('takes one, and says no once there are none', async () => {
    const person = await newUser();
    expect(await spend(person)).toBe(false);
    await db.query('insert into public.ai_credits (account_id, balance) values ($1, 1)', [person]);
    expect(await spend(person)).toBe(true);
    expect(await spend(person)).toBe(false);
    expect(await balance(person)).toBe(0);
  });

  it('is not for someone signed out', async () => {
    expect(await fails(() => spend(null))).toMatch(/permission denied/);
  });
});
