// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/** Runs the real migrations in PGlite and acts as the Supabase roles, same setup as rules.test.ts. */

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
const newUser = async (ageDays = 3) => {
  const id = `00000000-0000-4000-8000-${String(++counter + 5000).padStart(12, '0')}`;
  await db.query('insert into auth.users (id, created_at, email_confirmed_at) values ($1, now() - $2::int * interval \'1 day\', now())', [id, ageDays]);
  return id;
};
async function as<T>(person: string | null, run: () => Promise<T>): Promise<T> {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [person ?? '']);
  await db.exec(person ? 'set role authenticated' : 'set role anon');
  try { return await run(); } finally { await db.exec('reset role'); }
}
const rows = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const code = async (run: () => Promise<unknown>) => { try { await run(); } catch (error) { return (error as { code?: string }).code ?? String(error); } return ''; };

const CAIRO_TODAY = "(now() at time zone 'Africa/Cairo')::date";
/** A report for an office, `daysAgo` days before the Cairo date. Pass note to add one. */
const report = (office: string, daysAgo = 0, note: string | null = null) =>
  db.query(`insert into public.office_reports (office_id, visit_day, wait, extra_papers, outcome, note) values ($1, ${CAIRO_TODAY} - $2::int, '30-60', false, 'done', $3)`, [office, daysAgo, note]);
const send = (person: string, office: string, daysAgo = 0, note: string | null = null) => as(person, () => report(office, daysAgo, note));
const publicRows = (office: string) => as(null, () => rows<Record<string, unknown>>('select * from public.office_reports_public where office_id = $1', [office]));

describe('office reports in the database', () => {
  it('lets a signed-in person report a visit today, and refuses a second report for the same office and day', async () => {
    const a = await newUser();
    await send(a, 'abbasiya');
    expect(await code(() => send(a, 'abbasiya'))).toBe('23505');
    await send(a, 'heliopolis', 1);
  });

  it('allows one report per account per office in 7 days, and another a week later', async () => {
    const a = await newUser();
    await send(a, 'city-stars', 3);
    // Within 6 days of the first one, on a different day: refused with the same code as a duplicate.
    expect(await code(() => send(a, 'city-stars', 0))).toBe('23505');
    expect(await code(() => send(a, 'city-stars', 6))).toBe('23505');
    // Another office is its own limit.
    await send(a, 'maxim-mall', 0);
    // 7 or more days apart is allowed. The trigger refuses old days, so set the old one up with it switched off.
    await db.exec('alter table public.office_reports disable trigger office_reports_before_insert');
    await db.query(`insert into public.office_reports (account_id, office_id, visit_day, wait, extra_papers, outcome) values ($1, 'rod-el-farag', ${CAIRO_TODAY} - 7, 'under-30', false, 'done')`, [a]);
    await db.exec('alter table public.office_reports enable trigger office_reports_before_insert');
    await send(a, 'rod-el-farag', 0);
    // Someone else is not affected.
    await send(await newUser(), 'city-stars', 0);
  });

  it('refuses a visit more than 6 days ago or in the future', async () => {
    const a = await newUser();
    expect(await code(() => send(a, 'heliopolis', 7))).toBe('22008');
    expect(await code(() => send(a, 'heliopolis', -1))).toBe('22008');
    expect(await code(() => send(a, 'heliopolis', 6))).toBe('');
  });

  it('refuses a note with a phone number', async () => {
    const a = await newUser();
    expect(await code(() => send(a, 'bouth', 0, 'call 01012345678'))).toBe('23514');
    expect(await code(() => send(a, 'bouth', 0, 'x'.repeat(201)))).toBe('23514');
  });

  it('shows an office only once 2 different people reported it', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await send(a, 'qubba');
    expect(await publicRows('qubba')).toHaveLength(0);
    await send(b, 'qubba', 2);
    const seen = await publicRows('qubba');
    expect(seen).toHaveLength(2);
    expect(Object.keys(seen[0]).sort()).toEqual(['extra_papers', 'id', 'note', 'office_id', 'outcome', 'service_id', 'visit_day', 'wait']);
  });

  it('does not count a fresh account toward the 2 people', async () => {
    const [a, fresh] = [await newUser(), await newUser(0)];
    await send(a, 'dar-el-salam');
    await send(fresh, 'dar-el-salam');
    expect(await publicRows('dar-el-salam')).toHaveLength(0);
    await send(await newUser(), 'dar-el-salam');
    expect(await publicRows('dar-el-salam')).toHaveLength(3);
  });

  it('hides a published note once 3 established people report it, until the reports are resolved', async () => {
    const [a, b] = [await newUser(), await newUser()];
    const mod = await newUser();
    await db.query('insert into public.moderators (account_id) values ($1)', [mod]);
    await send(a, 'new-cairo', 0, 'Quiet before ten');
    await send(b, 'new-cairo');
    await as(mod, () => db.query("update public.office_reports set note_status = 'published' where office_id = 'new-cairo' and note is not null"));
    const noteId = (await rows<{ id: string }>("select id from public.office_reports where office_id = 'new-cairo' and note is not null"))[0].id;
    const flag = (person: string) => as(person, () => db.query("insert into public.reports (target_type, target_id, reason) values ('office-note', $1, 'other')", [noteId]));
    const notes = async () => (await publicRows('new-cairo')).map(r => r.note).sort();
    expect(await notes()).toEqual(['Quiet before ten', null]);
    await flag(await newUser());
    await flag(await newUser());
    // A fresh account does not count.
    await flag(await newUser(0));
    expect(await notes()).toEqual(['Quiet before ten', null]);
    await flag(await newUser());
    expect(await notes()).toEqual([null, null]);
    // The row itself stays, only the note goes.
    expect(await publicRows('new-cairo')).toHaveLength(2);
    await db.query("update public.reports set resolved_at = now() where target_id = $1", [noteId]);
    expect(await notes()).toEqual(['Quiet before ten', null]);
  });

  it('holds a note until a moderator publishes it, and lets nobody else change note_status', async () => {
    const [a, b] = [await newUser(), await newUser()];
    const mod = await newUser();
    await db.query('insert into public.moderators (account_id) values ($1)', [mod]);
    await send(a, 'amireya', 0, 'Crowded but quick');
    await send(b, 'amireya');
    expect((await rows<{ note_status: string }>("select note_status from public.office_reports where office_id = 'amireya' and note is not null"))[0].note_status).toBe('held');
    expect((await rows<{ note_status: string | null }>("select note_status from public.office_reports where office_id = 'amireya' and note is null"))[0].note_status).toBeNull();
    expect((await publicRows('amireya')).map(r => r.note)).toEqual([null, null]);

    await as(a, () => db.query("update public.office_reports set note_status = 'published' where office_id = 'amireya'"));
    expect(await code(() => as(a, () => db.query("update public.office_reports set note = 'other' where office_id = 'amireya'")))).toBe('42501');
    expect((await publicRows('amireya')).map(r => r.note)).toEqual([null, null]);

    await as(mod, () => db.query("update public.office_reports set note_status = 'published' where office_id = 'amireya' and note is not null"));
    expect((await publicRows('amireya')).map(r => r.note).sort()).toEqual(['Crowded but quick', null]);
  });

  it('leaves a visit 14 days old out of the public view', async () => {
    const [a, b] = [await newUser(), await newUser()];
    // The trigger refuses old days, so switch it off for these two setup rows only.
    await db.exec('alter table public.office_reports disable trigger office_reports_before_insert');
    for (const [person, days] of [[a, 14], [b, 13]] as const) {
      await db.query(`insert into public.office_reports (account_id, office_id, visit_day, wait, extra_papers, outcome) values ($1, 'madinaty', ${CAIRO_TODAY} - $2::int, 'under-30', false, 'done')`, [person, days]);
    }
    await db.exec('alter table public.office_reports enable trigger office_reports_before_insert');
    // Only the 13-day-old visit is in the window, so just one account counts and nothing shows.
    expect(await publicRows('madinaty')).toHaveLength(0);
    const c = await newUser();
    await send(c, 'madinaty');
    expect(await publicRows('madinaty')).toHaveLength(2);
  });
});
