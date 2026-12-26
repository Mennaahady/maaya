// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

/** Office visits and "I'm here now" against a real database in memory: anonymous, contributor, another account, moderator. */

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
beforeEach(async () => { await db.exec('delete from public.office_queue_now; delete from public.office_reports; delete from public.blocked_accounts; delete from public.banned_accounts;'); });

let counter = 0;
const newId = () => `00000000-0000-4000-9100-${String(++counter).padStart(12, '0')}`;
async function newUser(age = '3 days'): Promise<string> {
  const id = newId();
  await db.query(`insert into auth.users (id, created_at, email_confirmed_at) values ($1, now() - interval '${age}', now())`, [id]);
  return id;
}
async function as<T>(person: string | null, run: () => Promise<T>): Promise<T> {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [person ?? '']);
  await db.exec(person ? 'set role authenticated' : 'set role anon');
  try { return await run(); } finally { await db.exec('reset role'); await db.exec("select set_config('request.jwt.claim.sub', '', false)"); }
}
const rows = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const fails = async (run: () => Promise<unknown>) => { try { await run(); return ''; } catch (error) { return String((error as Error).message); } };

const visit = (person: string, extra: { office?: string; service?: string | null; papers?: string[] | null; note?: string } = {}) => as(person, () => rows<{ id: string }>(
  `insert into public.office_reports (account_id, office_id, visit_day, wait, extra_papers, outcome, note, service_id, paper_kinds)
   values ($1, $2, (now() at time zone 'Africa/Cairo')::date, '30-60', $3, 'done', $4, $5, $6) returning id`,
  [person, extra.office ?? 'heliopolis', Boolean(extra.papers), extra.note ?? null, extra.service ?? null, extra.papers ?? null]));
const publicVisits = () => as(null, () => rows<{ office_id: string; service_id: string | null; note: string | null }>('select * from public.office_reports_public'));
const papers = () => as(null, () => rows<{ kind: string; people: number }>('select * from public.office_papers_public'));
const here = (person: string, wait = '30-60', office = 'heliopolis') => as(person, () => rows('insert into public.office_queue_now (account_id, office_id, wait) values ($1, $2, $3)', [person, office, wait]));
const current = (viewer: string | null = null) => as(viewer, () => rows<{ office_id: string; wait: string; people: number; office_people: number; latest_at: Date; valid_until: Date }>('select * from public.office_queue_current()'));
const age = (person: string, minutes: number) => db.query(`update public.office_queue_now set created_at = now() - interval '${minutes} minutes' where account_id = $1`, [person]);

describe('office visits with a service and papers', () => {
  it('shows a service only when 2 different people named it for that office', async () => {
    const [a, b, c] = [await newUser(), await newUser(), await newUser()];
    await visit(a, { service: 'residence-apply' });
    await visit(b, { service: 'passport-new' });
    await visit(c);
    expect((await publicVisits()).map(row => row.service_id)).toEqual([null, null, null]);
    const d = await newUser();
    await visit(d, { service: 'passport-new' });
    expect((await publicVisits()).map(row => row.service_id).filter(Boolean)).toEqual(['passport-new', 'passport-new']);
  });

  it('reports a paper only from 2 independent matching visits, and never shows one person’s', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await visit(a, { service: 'passport-new', papers: ['photos', 'other'] });
    expect(await papers()).toEqual([]);
    await visit(b, { service: 'passport-new', papers: ['photos'] });
    expect((await papers()).map(row => [row.kind, row.people])).toEqual([['photos', 2]]);
    expect(Object.keys((await publicVisits())[0])).not.toContain('paper_kinds');
  });

  it('leaves out new and banned accounts, and removes a withdrawn visit at once', async () => {
    const [a, b, fresh] = [await newUser(), await newUser(), await newUser('1 hour')];
    await visit(a);
    await visit(fresh);
    expect(await publicVisits()).toEqual([]);
    const sent = await visit(b);
    expect((await publicVisits()).length).toBeGreaterThan(0);
    await db.query('insert into public.banned_accounts (account_id) values ($1)', [b]);
    expect(await publicVisits()).toEqual([]);
    await db.query('delete from public.banned_accounts');
    // Someone else cannot take it back.
    await as(a, () => rows('delete from public.office_reports where id = $1', [sent[0].id]));
    expect(await rows('select 1 from public.office_reports where id = $1', [sent[0].id])).toHaveLength(1);
    await as(b, () => rows('delete from public.office_reports where id = $1', [sent[0].id]));
    expect(await publicVisits()).toEqual([]);
    // And a corrected one may follow.
    expect(await visit(b, { service: 'passport-new' })).toHaveLength(1);
  });

  it('refuses a paper category without an extra paper, and an unknown one', async () => {
    const a = await newUser();
    expect(await fails(() => as(a, () => rows(`insert into public.office_reports (account_id, office_id, visit_day, wait, extra_papers, outcome, paper_kinds) values ($1, 'qubba', (now() at time zone 'Africa/Cairo')::date, '30-60', false, 'done', array['photos'])`, [a])))).toMatch(/check constraint/);
    expect(await fails(() => visit(a, { papers: ['passport-number'] }))).toMatch(/check constraint/);
  });

  it('never shows anonymous people a held note or an account id', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await visit(a, { note: 'They asked for a form' });
    await visit(b);
    const shown = await publicVisits();
    expect(shown.every(row => row.note === null)).toBe(true);
    expect(Object.keys(shown[0])).not.toContain('account_id');
    expect(await fails(() => as(null, () => rows('select * from public.office_reports')))).toMatch(/permission denied/);
    expect(await fails(() => as(null, () => rows('select * from public.office_reports_counted')))).toMatch(/permission denied/);
  });
});

describe('"I’m here now"', () => {
  it('shows nothing for nobody or one person', async () => {
    expect(await current()).toEqual([]);
    await here(await newUser());
    expect(await current()).toEqual([]);
  });

  it('counts each account once, shows disagreement, and says when it stops being true', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await here(a, 'under-30');
    await age(a, 50);
    await here(a, 'over-2h');
    await here(b, 'under-30');
    await age(b, 20);
    const shown = await current();
    expect(shown.map(row => [row.wait, row.people, row.office_people]).sort()).toEqual([['over-2h', 1, 2], ['under-30', 1, 2]]);
    // b is the older of the two counted, so in 40 minutes only one is left.
    expect(Math.round((shown[0].valid_until.getTime() - Date.now()) / 60000)).toBe(40);
  });

  it('goes when a report gets old or is withdrawn', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await here(a);
    await here(b);
    expect(await current()).toHaveLength(1);
    await age(a, 61);
    expect(await current()).toEqual([]);
    await age(a, 1);
    await as(b, () => rows('delete from public.office_queue_now where account_id = $1', [b]));
    expect(await current()).toEqual([]);
  });

  it('leaves out banned, new and blocked accounts', async () => {
    const [a, b, viewer, fresh] = [await newUser(), await newUser(), await newUser(), await newUser('1 hour')];
    await here(a);
    await here(fresh);
    expect(await current()).toEqual([]);
    await here(b);
    await db.query(`insert into public.blocked_accounts (blocker_id, blocked_id, anonymous, label) values ($1, $2, true, 'x')`, [viewer, b]);
    expect(await current(viewer)).toEqual([]);
    expect(await current()).toHaveLength(1);
    await db.query('insert into public.banned_accounts (account_id) values ($1)', [b]);
    expect(await current()).toEqual([]);
  });

  it('limits writes, takes the server’s time and keeps rows private', async () => {
    const [a, other] = [await newUser(), await newUser()];
    await here(a);
    expect(await fails(() => here(a, '1-2h'))).toMatch(/last 10 minutes/);
    expect(await fails(() => as(a, () => rows(`insert into public.office_queue_now (account_id, office_id, wait, created_at) values ($1, 'qubba', '30-60', now() - interval '3 hours')`, [a])))).toMatch(/permission denied/);
    for (const office of ['qubba', 'amireya', 'madinaty', 'new-cairo', 'may-15']) await here(a, '30-60', office);
    expect(await fails(() => here(a, '30-60', 'abbasiya'))).toMatch(/Too many/);
    expect(await as(other, () => rows('select * from public.office_queue_now'))).toEqual([]);
    expect(await fails(() => as(null, () => rows('select * from public.office_queue_now')))).toMatch(/permission denied/);
    const victim = await newUser();
    expect(await fails(() => as(other, () => rows('insert into public.office_queue_now (account_id, office_id, wait) values ($1, $2, $3)', [victim, 'bouth', '30-60'])))).toMatch(/row-level security/);
  });
});
