// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/** A held question or credit is kept only when an answer is delivered. Harness as in credits.test.ts. */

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

type Held = { access: string; hold: string | null };
const hold = (person: string, request: string, free = 0) => as(person, async () => (await rows<Held>('select * from public.hold_ai_question($1, $2)', [free, request]))[0]);
const settle = async (id: string, delivered: boolean) => (await rows<{ settle_ai_question: boolean }>('select public.settle_ai_question($1, $2)', [id, delivered]))[0].settle_ai_question;
const balance = async (account: string) => (await rows<{ balance: number }>('select balance from public.ai_credits where account_id = $1', [account]))[0]?.balance;
const asked = async (account: string) => (await rows<{ questions: number }>('select questions from public.ai_usage where account_id = $1', [account]))[0]?.questions;
async function withCredits(n: number) {
  const person = await newUser();
  await db.query('insert into public.ai_credits (account_id, balance) values ($1, $2)', [person, n]);
  return person;
}

describe('a held credit', () => {
  it('is kept when the answer arrives', async () => {
    const person = await withCredits(2);
    const held = await hold(person, newId());
    expect(held.access).toBe('credit');
    expect(await settle(held.hold!, true)).toBe(true);
    expect(await balance(person)).toBe(1);
  });

  it('comes back when it does not, and only once', async () => {
    const person = await withCredits(1);
    const held = await hold(person, newId());
    expect(await settle(held.hold!, false)).toBe(true);
    expect(await settle(held.hold!, false)).toBe(false);
    expect(await balance(person)).toBe(1);
  });

  it('is taken once for a request sent twice at the same moment', async () => {
    const person = await withCredits(3);
    const request = newId();
    expect((await hold(person, request)).access).toBe('credit');
    expect((await hold(person, request)).access).toBe('running');
    expect(await balance(person)).toBe(2);
  });

  it('lets a delivered answer be asked for again once for nothing, and no more', async () => {
    const person = await withCredits(3);
    const request = newId();
    await settle((await hold(person, request)).hold!, true);
    expect(await hold(person, request)).toEqual({ access: 'replay', hold: null });
    expect((await hold(person, request)).access).toBe('credit');
    expect(await balance(person)).toBe(1);
  });

  it('comes back after five minutes when the server never said how it ended', async () => {
    const person = await withCredits(1);
    const held = await hold(person, newId());
    await db.query("update public.ai_holds set created_at = now() - interval '6 minutes' where id = $1", [held.hold]);
    expect((await hold(person, newId())).access).toBe('credit');
    expect(await settle(held.hold!, false)).toBe(false);
  });

  it('gives back a free question of the day too', async () => {
    const person = await newUser();
    const held = await hold(person, newId(), 1);
    expect(held.access).toBe('free');
    await settle(held.hold!, false);
    expect(await asked(person)).toBe(0);
    expect((await hold(person, newId(), 1)).access).toBe('free');
    expect((await hold(person, newId(), 1)).access).toBe('limit');
  });

  it('cannot be settled or read by the person it belongs to', async () => {
    const person = await withCredits(1);
    const held = await hold(person, newId());
    expect(await fails(() => as(person, () => settle(held.hold!, false)))).toMatch(/permission denied/);
    expect(await fails(() => as(person, () => rows('select * from public.ai_holds')))).toMatch(/permission denied/);
    expect(await fails(() => as(null, () => rows('select * from public.hold_ai_question(1, $1)', [newId()])))).toMatch(/permission denied/);
  });
});
