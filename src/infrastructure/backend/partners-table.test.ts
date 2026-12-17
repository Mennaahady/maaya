// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/** The partners table, proven in a real Postgres (PGlite) with the real migrations, as the roles Supabase uses. */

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

async function as<T>(role: 'anon' | 'authenticated', run: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`);
  try { return await run(); } finally { await db.exec('reset role'); }
}
const add = (id: string, extra = '') => db.query(
  `insert into public.partners (id, name, offer_en, offer_ar, phone, website, logo_path, logo_width, logo_height${extra ? `, ${extra.split('=')[0]}` : ''})
   values ($1, 'Name', 'Offer.', 'عرض.', '+20 10 00000000', 'https://x.example/', '/partners/logos/x.png', 10, 10${extra ? `, ${extra.split('=')[1]}` : ''})`, [id]);
const visible = async () => (await as('anon', () => db.query<{ id: string }>('select id from public.partners order by id'))).rows.map(row => row.id);

describe('partners table', () => {
  it('starts with Ankhora, under the visiting topic', async () => {
    const { rows } = await db.query<{ topics: string[]; logo_path: string }>("select topics, logo_path from public.partners where id = 'ankhora'");
    expect(rows).toEqual([{ topics: ['visiting'], logo_path: '/partners/ankhora.svg' }]);
  });

  it('shows anyone only the listings that are live today', async () => {
    await add('live');
    await add('off', 'active=false');
    await add('later', "starts_on=(now() at time zone 'Africa/Cairo')::date + 1");
    await add('ended', "ends_on=(now() at time zone 'Africa/Cairo')::date - 1");
    await add('last-day', "ends_on=(now() at time zone 'Africa/Cairo')::date");
    expect(await visible()).toEqual(['ankhora', 'last-day', 'live']);
    expect((await as('authenticated', () => db.query<{ id: string }>('select id from public.partners'))).rows.map(row => row.id).sort()).toEqual(['ankhora', 'last-day', 'live']);
  });

  it('lets nobody but the owner change it', async () => {
    await expect(as('anon', () => db.query("update public.partners set name = 'Hacked' where id = 'live'"))).rejects.toThrow();
    await expect(as('authenticated', () => db.query("delete from public.partners where id = 'live'"))).rejects.toThrow();
    await expect(as('anon', () => add('sneaky'))).rejects.toThrow();
  });

  it('refuses a row that breaks a rule', async () => {
    await expect(add('Bad Id')).rejects.toThrow();
    await expect(db.query("insert into public.partners (id, name, offer_en, offer_ar, phone, website, logo_path, logo_width, logo_height) values ('x1', 'N', 'O', 'ع', '+20 10 00000000', 'http://x.example/', '/partners/logos/x.png', 10, 10)")).rejects.toThrow();
    await expect(db.query("insert into public.partners (id, name, offer_en, offer_ar, phone, website, logo_path, logo_width, logo_height) values ('x2', 'N', 'O', 'ع', '+20 10 00000000', 'https://x.example/', 'https://evil.example/x.png', 10, 10)")).rejects.toThrow();
    await expect(db.query("insert into public.partners (id, name, offer_en, offer_ar, phone, website, logo_path, logo_width, logo_height) values ('x3', 'N', 'O', 'ع', 'call me', 'https://x.example/', '/partners/logos/x.png', 10, 10)")).rejects.toThrow();
  });
});
