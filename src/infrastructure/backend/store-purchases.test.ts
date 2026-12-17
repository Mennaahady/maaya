// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/** Plus bought in the apps, proven in a real Postgres (PGlite) with the real migrations, as the roles Supabase uses. */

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
  grant usage on schema public to anon, authenticated, service_role;
`;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(FAKE_SUPABASE);
  for (const file of readdirSync(MIGRATIONS).filter(name => name.endsWith('.sql')).sort()) await db.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
}, 60000);

afterAll(async () => { await db.close(); });

const person = async (n: number) => {
  const id = `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
  await db.query('insert into auth.users (id) values ($1) on conflict do nothing', [id]);
  return id;
};
async function asServer<T>(run: () => Promise<T>): Promise<T> {
  await db.exec('set role service_role');
  try { return await run(); } finally { await db.exec('reset role'); }
}
const grant = (account: string | null, transaction: string, pass = 'month', store = 'apple', token: string | null = null, test = false) =>
  asServer(async () => (await db.query<{ r: string }>('select public.grant_store_pass($1, $2, $3, $4, $5, $6, $7) as r', [store, transaction, account, `com.maayaapp.app.plus.${pass}`, pass, token, test])).rows[0].r);
const refund = (transaction: string, store = 'apple') =>
  asServer(async () => (await db.query<{ r: boolean }>('select public.refund_store_pass($1, $2) as r', [store, transaction])).rows[0].r);
const daysLeft = async (account: string) =>
  (await db.query<{ days: number }>('select round(extract(epoch from ends_at - now()) / 86400)::int as days from public.plus_access where account_id = $1', [account])).rows[0]?.days;

describe('grant_store_pass', () => {
  it('gives a month or a year of Plus for a transaction, once', async () => {
    const [a, b] = [await person(1), await person(2)];
    expect(await grant(a, 'T-1', 'month')).toBe('granted');
    expect(await daysLeft(a)).toBeGreaterThanOrEqual(28);
    expect(await daysLeft(a)).toBeLessThanOrEqual(31);
    expect(await grant(b, 'T-2', 'year')).toBe('granted');
    expect(await daysLeft(b)).toBeGreaterThanOrEqual(365);
  });

  it('gives nothing for a transaction it has seen: the same account sending it again, or a restore', async () => {
    const a = await person(3);
    expect(await grant(a, 'T-3', 'month')).toBe('granted');
    const before = await daysLeft(a);
    expect(await grant(a, 'T-3', 'month')).toBe('already');
    expect(await grant(a, 'T-3', 'year')).toBe('already');
    expect(await daysLeft(a)).toBe(before);
  });

  it('gives nothing to a second account that sends a transaction the first one used', async () => {
    const [a, b] = [await person(4), await person(5)];
    expect(await grant(a, 'T-4')).toBe('granted');
    expect(await grant(b, 'T-4')).toBe('other-account');
    expect(await daysLeft(b)).toBeUndefined();
  });

  it('keeps Apple and Google transaction ids apart', async () => {
    const a = await person(6);
    expect(await grant(a, 'SAME-1', 'month', 'apple')).toBe('granted');
    expect(await grant(a, 'SAME-1', 'month', 'google', 'tok')).toBe('granted');
  });

  it('adds to time already bought, on the website or with a code', async () => {
    const d = await person(7);
    await db.query("insert into public.plus_access (account_id, ends_at) values ($1, now() + interval '30 days')", [d]);
    expect(await grant(d, 'T-7', 'year')).toBe('granted');
    expect(await daysLeft(d)).toBeGreaterThanOrEqual(395);
  });

  it('refuses an account that is gone, a missing account, or a pass that is not sold', async () => {
    expect(await grant('99999999-0000-0000-0000-000000000000', 'T-8')).toBe('no-account');
    expect(await grant(null, 'T-9')).toBe('no-account');
    const a = await person(8);
    expect(await grant(a, 'T-10', 'week')).toBe('invalid');
    expect(await grant(a, 'T-11', 'month', 'amazon')).toBe('invalid');
    expect(await daysLeft(a)).toBeUndefined();
  });

  it('marks a test purchase, and remembers the Google token', async () => {
    const a = await person(9);
    expect(await grant(a, 'GPA.1', 'month', 'google', 'token-9', true)).toBe('granted');
    const row = (await db.query<{ is_test: boolean; purchase_token: string; status: string }>("select is_test, purchase_token, status from public.store_transactions where transaction_id = 'GPA.1'")).rows[0];
    expect(row).toEqual({ is_test: true, purchase_token: 'token-9', status: 'granted' });
  });
});

describe('refund_store_pass', () => {
  it('takes back the time that transaction gave, once, and a replay of it gives nothing back', async () => {
    const a = await person(10);
    await grant(a, 'R-1', 'month');
    await grant(a, 'R-2', 'year');
    const full = await daysLeft(a);
    expect(await refund('R-1')).toBe(true);
    expect(await daysLeft(a)).toBeLessThan(full!);
    expect(await refund('R-1')).toBe(false);
    expect(await grant(a, 'R-1', 'month')).toBe('refunded');
    expect(await daysLeft(a)).toBeGreaterThanOrEqual(365 - 1);
  });

  it('knows nothing of a transaction it never granted', async () => {
    expect(await refund('NEVER')).toBe(false);
  });
});

describe('who may touch it', () => {
  it('lets only the server grant, refund or read', async () => {
    const a = await person(11);
    for (const role of ['anon', 'authenticated']) {
      await db.exec(`set role ${role}`);
      try {
        await expect(db.query('select public.grant_store_pass($1, $2, $3, $4, $5, $6, $7)', ['apple', 'X', a, 'p', 'year', null, false])).rejects.toThrow();
        await expect(db.query("select public.refund_store_pass('apple', 'X')")).rejects.toThrow();
        await expect(db.query('select * from public.store_transactions')).rejects.toThrow();
      } finally { await db.exec('reset role'); }
    }
  });

  it('shows a buyer in the app as paid on the moderator list, and a tester as not paid', async () => {
    const [paid, tester, mod] = [await person(12), await person(13), await person(14)];
    await grant(paid, 'L-1', 'month', 'google', 'tok-l1', false);
    await grant(tester, 'L-2', 'month', 'google', 'tok-l2', true);
    await db.query('insert into public.moderators (account_id) values ($1)', [mod]);
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [mod]);
    await db.exec('set role authenticated');
    let rows;
    try { rows = (await db.query<{ account_id: string; paid: boolean }>('select account_id, paid from public.list_plus_people()')).rows; } finally { await db.exec('reset role'); }
    const byId = Object.fromEntries(rows.map(row => [row.account_id, row.paid]));
    expect(byId[paid]).toBe(true);
    expect(byId[tester]).toBe(false);
  });
});
