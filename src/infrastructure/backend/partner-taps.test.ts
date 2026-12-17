// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Partner tap counts, proven in a real Postgres (PGlite) with the real migrations. Same harness as
 * credits.test.ts: Supabase's own `auth` pieces are faked, and each call runs as the role Supabase would use.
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
  grant usage on schema public to anon, authenticated, service_role;
`;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(FAKE_SUPABASE);
  for (const file of readdirSync(MIGRATIONS).filter(name => name.endsWith('.sql')).sort()) await db.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
}, 60000);

afterAll(async () => { await db.close(); });

async function as<T>(role: 'service_role' | 'anon' | 'authenticated', run: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`);
  try { return await run(); } finally { await db.exec('reset role'); }
}
const tap = (partner: string, button: string, place: string) =>
  as('service_role', () => db.query('select public.count_partner_tap($1, $2, $3)', [partner, button, place]));
const rows = async (partner: string) =>
  (await db.query<{ button: string; place: string; month: string; taps: number; this_month: string }>(
    "select button, place, month::text, taps, date_trunc('month', now() at time zone 'Africa/Cairo')::date::text as this_month from public.partner_taps where partner_id = $1 order by button, place",
    [partner],
  )).rows;

describe('partner tap counts', () => {
  it('service_role counts a tap and adds to it on the next one', async () => {
    await tap('ankhora', 'call', 'partners');
    await tap('ankhora', 'call', 'partners');
    const found = await rows('ankhora');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ button: 'call', place: 'partners', taps: 2 });
    expect(found[0].month).toBe(found[0].this_month);
  });

  it('keeps button and place apart', async () => {
    await tap('ankhora', 'website', 'partners');
    await tap('ankhora', 'call', 'answer');
    expect((await rows('ankhora')).map(row => `${row.button}/${row.place}/${row.taps}`)).toEqual(['call/answer/1', 'call/partners/2', 'website/partners/1']);
  });

  it('refuses a bad button, place or partner id', async () => {
    await expect(tap('ankhora', 'sms', 'partners')).rejects.toThrow();
    await expect(tap('ankhora', 'call', 'home')).rejects.toThrow();
    await expect(tap('Bad Id', 'call', 'partners')).rejects.toThrow();
    await expect(tap('a'.repeat(41), 'call', 'partners')).rejects.toThrow();
    expect(await rows('Bad Id')).toEqual([]);
  });

  it('anon and authenticated can neither count nor read', async () => {
    for (const role of ['anon', 'authenticated'] as const) {
      await expect(as(role, () => db.query("select public.count_partner_tap('ankhora', 'call', 'partners')"))).rejects.toThrow(/permission denied/);
      await expect(as(role, () => db.query('select * from public.partner_taps'))).rejects.toThrow(/permission denied/);
      await expect(as(role, () => db.query('select * from public.partner_taps_by_month'))).rejects.toThrow(/permission denied/);
    }
  });

  it('the monthly view sums calls and website opens across places', async () => {
    await tap('freshn', 'call', 'partners');
    await tap('freshn', 'call', 'answer');
    await tap('freshn', 'website', 'answer');
    const { rows: view } = await db.query<{ calls: number; website: number; total: number }>("select calls, website, total from public.partner_taps_by_month where partner_id = 'freshn'");
    expect(view).toEqual([{ calls: 2, website: 1, total: 3 }]);
  });

  it('the monthly view runs with the reader\'s rights, not its owner\'s', async () => {
    const { rows: found } = await db.query<{ options: string[] | null }>("select reloptions as options from pg_class where relname = 'partner_taps_by_month'");
    expect(found[0].options).toContain('security_invoker=true');
  });

  it('the monthly view shows 0, not blank, for a button nobody tapped', async () => {
    await tap('only-calls', 'call', 'partners');
    const { rows: view } = await db.query<{ calls: number; website: number; total: number }>("select calls, website, total from public.partner_taps_by_month where partner_id = 'only-calls'");
    expect(view).toEqual([{ calls: 1, website: 0, total: 1 }]);
  });
});
