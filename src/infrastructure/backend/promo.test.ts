// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/** Promo codes, proven in a real Postgres (PGlite) with the real migrations, as the roles Supabase uses. */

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
  await db.exec("insert into public.promo_codes (code, days, max_uses) values ('TRYIT', 7, 2), ('OFF1', 7, 5), ('PAST', 7, 5); update public.promo_codes set active = false where code = 'OFF1'; update public.promo_codes set ends_on = '2020-01-01' where code = 'PAST';");
}, 60000);

afterAll(async () => { await db.close(); });

const person = async (n: number) => {
  const id = `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
  await db.query('insert into auth.users (id) values ($1) on conflict do nothing', [id]);
  return id;
};
async function redeem(account: string | null, code: string, role = 'authenticated') {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [account ?? '']);
  await db.exec(`set role ${role}`);
  try { return (await db.query<{ r: string }>('select public.redeem_promo($1) as r', [code])).rows[0].r; } finally { await db.exec('reset role'); }
}
const daysLeft = async (account: string) =>
  (await db.query<{ days: number }>('select round(extract(epoch from ends_at - now()) / 86400)::int as days from public.plus_access where account_id = $1', [account])).rows[0]?.days;

describe('promo codes', () => {
  it('give the days of Plus once to each account, however the code is typed, until the places are gone', async () => {
    const [a, b, c] = [await person(1), await person(2), await person(3)];
    expect(await redeem(a, ' tryit ')).toBe('ok');
    expect(await daysLeft(a)).toBe(7);
    expect(await redeem(a, 'TRYIT')).toBe('already');
    expect(await daysLeft(a)).toBe(7);
    expect(await redeem(b, 'TRYIT')).toBe('ok');
    expect(await redeem(c, 'TRYIT')).toBe('used-up');
    expect(await daysLeft(c)).toBeUndefined();
  });

  it('add to time already bought', async () => {
    const d = await person(4);
    await db.query("insert into public.plus_access (account_id, ends_at) values ($1, now() + interval '30 days')", [d]);
    await db.exec("insert into public.promo_codes (code, days, max_uses) values ('MORE', 7, 1)");
    expect(await redeem(d, 'MORE')).toBe('ok');
    expect(await daysLeft(d)).toBe(37);
  });

  it('refuse a wrong, switched off or ended code, and anyone signed out', async () => {
    const e = await person(5);
    for (const code of ['NOPE', 'OFF1', 'PAST']) expect(await redeem(e, code), code).toBe('invalid');
    expect(await redeem(null, 'TRYIT')).toBe('signed-out');
    await expect(redeem(null, 'TRYIT', 'anon')).rejects.toThrow();
  });

  it('cannot be read or changed by anyone but the owner', async () => {
    for (const role of ['anon', 'authenticated']) {
      for (const sql of ['select * from public.promo_codes', "insert into public.promo_codes (code, days, max_uses) values ('MINE', 366, 999)", 'select * from public.promo_redemptions']) {
        await db.exec(`set role ${role}`);
        try { await expect(db.query(sql), `${role}: ${sql}`).rejects.toThrow(); } finally { await db.exec('reset role'); }
      }
    }
  });
});
