// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * These tests run the real migrations in a real Postgres (PGlite) and act as the two Supabase roles, so
 * the security rules are proven rather than assumed. Supabase's own `auth` pieces are faked below.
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
const newId = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;
/** An account that has been around a while with a confirmed email, so its actions count. */
async function newUser(): Promise<string> { return newAccount(); }
/** An account of a chosen age and email state, to test who counts. */
async function newAccount(options: { ageDays?: number; confirmed?: boolean } = {}): Promise<string> {
  const id = newId();
  await db.query('insert into auth.users (id, created_at, email_confirmed_at) values ($1, now() - make_interval(days => $2), case when $3 then now() else null end)', [id, options.ageDays ?? 3, options.confirmed ?? true]);
  return id;
}

/** Run a function as a signed-in person (their id) or as a visitor (null), with the role Supabase would use. */
async function as<T>(person: string | null, run: () => Promise<T>): Promise<T> {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [person ?? '']);
  await db.exec(person ? 'set role authenticated' : 'set role anon');
  try { return await run(); } finally { await db.exec('reset role'); }
}
const rows = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const fails = async (run: () => Promise<unknown>) => { let message = ''; try { await run(); } catch (error) { message = String((error as Error).message); } return message; };
async function makeModerator(): Promise<string> {
  const id = await newUser();
  await db.query('insert into public.moderators (account_id) values ($1)', [id]);
  return id;
}

const checkIn = (id: string, step: string, over: Record<string, unknown> = {}) =>
  db.query("insert into public.check_ins (account_id, procedure_id, step_id, stance, cost) values ($1, 'poa', $2, $3, $4)", [id, step, over.stance ?? 'same', over.cost ?? null]);

describe('check-ins', () => {
  it('lets a person write and read their own, and nobody else see or change them', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await as(a, () => checkIn(a, 's1'));
    expect(await as(a, () => rows('select * from public.check_ins'))).toHaveLength(1);
    expect(await as(b, () => rows('select * from public.check_ins'))).toHaveLength(0);
    await as(b, () => db.query("update public.check_ins set stance = 'different'"));
    expect((await rows('select stance from public.check_ins where account_id = $1', [a]))[0]).toEqual({ stance: 'same' });
    await as(b, () => db.query('delete from public.check_ins'));
    expect(await rows('select 1 from public.check_ins where account_id = $1', [a])).toHaveLength(1);
  });

  it('refuses a check-in written in someone else’s name', async () => {
    const [a, b] = [await newUser(), await newUser()];
    expect(await fails(() => as(a, () => checkIn(b, 's-forged')))).toMatch(/row-level security/i);
  });

  it('counts one account once per step', async () => {
    const a = await newUser();
    await as(a, () => checkIn(a, 's-once'));
    expect(await fails(() => as(a, () => checkIn(a, 's-once')))).toMatch(/unique|duplicate/i);
  });

  it('refuses bad values: stance, length, cost, and personal details in the note', async () => {
    const a = await newUser();
    const insert = (note: string, stance = 'same', cost: number | null = null) =>
      as(a, () => db.query("insert into public.check_ins (account_id, procedure_id, step_id, stance, note, cost) values ($1, 'poa', $2, $3, $4, $5)", [a, `bad-${Math.random()}`, stance, note, cost]));
    expect(await fails(() => insert('', 'maybe'))).toMatch(/check/i);
    expect(await fails(() => insert('x'.repeat(281)))).toMatch(/check/i);
    expect(await fails(() => insert('', 'same', -1))).toMatch(/check/i);
    expect(await fails(() => insert('', 'same', 1_000_001))).toMatch(/check/i);
    expect(await fails(() => insert('write to me at a.b@example.com'))).toMatch(/check/i);
    expect(await fails(() => insert('call 01012345678'))).toMatch(/check/i);
    expect(await fails(() => insert('رقمي ٠١٠١٢٣٤٥٦٧٨'))).toMatch(/check/i);
    expect(await fails(() => insert('ID 2900 1011 2345 67'))).toMatch(/check/i);
    expect(await fails(() => insert('it took 3 hours and 2 visits', 'different', 25.5))).toBe('');
  });

  it('shows the public only steps that 5 different people checked, with no account id and no note', async () => {
    const users = await Promise.all([1, 2, 3, 4, 5].map(newUser));
    for (const u of users.slice(0, 4)) await as(u, () => db.query("insert into public.check_ins (account_id, procedure_id, step_id, stance, note, cost) values ($1, 'pub', 'p1', 'same', 'private note', 40)", [u]));
    expect(await as(null, () => rows("select * from public.check_ins_public where procedure_id = 'pub'"))).toHaveLength(0);
    await as(users[4], () => db.query("insert into public.check_ins (account_id, procedure_id, step_id, stance, note, cost) values ($1, 'pub', 'p1', 'different', 'another private note', 60)", [users[4]]));
    const visible = await as(null, () => rows<Record<string, unknown>>("select * from public.check_ins_public where procedure_id = 'pub'"));
    expect(visible).toHaveLength(5);
    expect(Object.keys(visible[0]).sort()).toEqual(['area', 'at', 'cost', 'id', 'institution', 'procedure_id', 'stance', 'step_id']);
    expect(JSON.stringify(visible)).not.toMatch(/private note|account_id/);
  });

  it('keeps the raw table closed to visitors', async () => {
    expect(await fails(() => as(null, () => rows('select * from public.check_ins')))).toMatch(/permission denied/i);
  });
});

describe('place ratings', () => {
  const rate = (id: string, place: string, stars: number) => db.query('insert into public.place_ratings (account_id, place_id, stars) values ($1, $2, $3)', [id, place, stars]);

  it('keeps stars between 1 and 5, one rating per person per place', async () => {
    const a = await newUser();
    expect(await fails(() => as(a, () => rate(a, 'osm-node-1', 0)))).toMatch(/check/i);
    expect(await fails(() => as(a, () => rate(a, 'osm-node-1', 6)))).toMatch(/check/i);
    await as(a, () => rate(a, 'osm-node-1', 4));
    expect(await fails(() => as(a, () => rate(a, 'osm-node-1', 5)))).toMatch(/unique|duplicate/i);
  });

  it('shows ratings publicly only for places 5 different people rated, without who', async () => {
    const users = await Promise.all([1, 2, 3, 4, 5].map(newUser));
    for (const u of users.slice(0, 4)) await as(u, () => rate(u, 'osm-node-77', 5));
    expect(await as(null, () => rows("select * from public.place_ratings_public where place_id = 'osm-node-77'"))).toHaveLength(0);
    await as(users[4], () => rate(users[4], 'osm-node-77', 3));
    const visible = await as(null, () => rows<Record<string, unknown>>("select * from public.place_ratings_public where place_id = 'osm-node-77'"));
    expect(visible).toHaveLength(5);
    expect(Object.keys(visible[0]).sort()).toEqual(['at', 'id', 'place_id', 'stars']);
  });
});

describe('stories', () => {
  const story = (id: string, over: Record<string, unknown> = {}) => {
    const v = { goal: 'Put the electricity in my name', institution: 'Electricity branch', area: 'Maadi', month: '2026-11', steps: 'I went with the lease and they asked for a second copy.', outcome: 'done', display: 'anonymous', first_name: null, status: 'held', ...over };
    return db.query('insert into public.stories (account_id, goal, institution, area, month, steps, outcome, display, first_name, status) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [id, v.goal, v.institution, v.area, v.month, v.steps, v.outcome, v.display, v.first_name, v.status]);
  };

  it('lands held, is visible only to its writer, and cannot be written as published', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await as(a, () => story(a));
    expect((await rows<{ status: string }>('select status from public.stories where account_id = $1', [a]))[0].status).toBe('held');
    expect(await as(a, () => rows('select * from public.stories'))).toHaveLength(1);
    expect(await as(b, () => rows('select * from public.stories'))).toHaveLength(0);
    expect(await as(null, () => rows('select * from public.stories_public'))).toEqual(expect.not.arrayContaining([expect.objectContaining({ goal: 'Put the electricity in my name' })]));
    expect(await fails(() => as(a, () => story(a, { status: 'published' })))).toMatch(/row-level security/i);
  });

  it('cannot be published or edited by its writer, only by a moderator, and then everyone sees it without who', async () => {
    const a = await newUser();
    const mod = await makeModerator();
    await as(a, () => story(a, { goal: 'Renew my residence card' }));
    const id = (await rows<{ id: string }>("select id from public.stories where goal = 'Renew my residence card'"))[0].id;

    await as(a, () => db.query("update public.stories set status = 'published' where id = $1", [id]));
    expect((await rows<{ status: string }>('select status from public.stories where id = $1', [id]))[0].status).toBe('held');

    await as(mod, () => db.query("update public.stories set status = 'published', reviewed_by = $2, reviewed_at = now() where id = $1", [id, mod]));
    const visible = await as(null, () => rows<Record<string, unknown>>("select * from public.stories_public where goal = 'Renew my residence card'"));
    expect(visible).toHaveLength(1);
    expect(Object.keys(visible[0])).not.toContain('account_id');
    expect(Object.keys(visible[0])).not.toContain('status');
  });

  it('shows a first name only when the writer chose to', async () => {
    const [a, b] = [await newUser(), await newUser()];
    const mod = await makeModerator();
    await as(a, () => story(a, { goal: 'Anon story', display: 'anonymous', first_name: 'Mona' }));
    await as(b, () => story(b, { goal: 'Named story', display: 'first-name', first_name: 'Sara' }));
    await as(mod, () => db.query("update public.stories set status = 'published' where goal in ('Anon story', 'Named story')"));
    const seen = await as(null, () => rows<{ goal: string; first_name: string | null }>("select goal, first_name from public.stories_public where goal in ('Anon story', 'Named story') order by goal"));
    expect(seen).toEqual([{ goal: 'Anon story', first_name: null }, { goal: 'Named story', first_name: 'Sara' }]);
  });

  it('refuses personal details and bad values in any text field', async () => {
    const a = await newUser();
    expect(await fails(() => as(a, () => story(a, { steps: 'Call me on 01012345678' })))).toMatch(/check/i);
    expect(await fails(() => as(a, () => story(a, { goal: 'mail a@b.co' })))).toMatch(/check/i);
    expect(await fails(() => as(a, () => story(a, { first_name: '0101234567890', display: 'first-name' })))).toMatch(/check/i);
    expect(await fails(() => as(a, () => story(a, { month: '2026-13' })))).toMatch(/check/i);
    expect(await fails(() => as(a, () => story(a, { outcome: 'great' })))).toMatch(/check/i);
    expect(await fails(() => as(a, () => story(a, { steps: '' })))).toMatch(/check/i);
  });

  it('allows 5 stories a day and no more', async () => {
    const a = await newUser();
    for (let i = 0; i < 5; i += 1) await as(a, () => story(a, { goal: `Story ${i}` }));
    expect(await fails(() => as(a, () => story(a, { goal: 'Story 6' })))).toMatch(/Too many stories/);
  });

  it('lets a writer delete their own held story', async () => {
    const a = await newUser();
    await as(a, () => story(a, { goal: 'To delete' }));
    await as(a, () => db.query("delete from public.stories where goal = 'To delete'"));
    expect(await rows("select 1 from public.stories where goal = 'To delete'")).toHaveLength(0);
  });
});

describe('places people add', () => {
  const addPlace = (id: string, name: string, over: Record<string, unknown> = {}) =>
    db.query('insert into public.user_places (account_id, kind, name, lat, lng, status) values ($1, $2, $3, $4, $5, $6)', [id, over.kind ?? 'fawry', name, over.lat ?? 30.04, over.lng ?? 31.23, over.status ?? 'pending']);
  const placeId = async (name: string) => (await rows<{ id: string }>('select id from public.user_places where name = $1', [name]))[0].id;

  it('starts pending, is hidden from the public, and cannot be added as visible', async () => {
    const a = await newUser();
    await as(a, () => addPlace(a, 'Hassan kiosk'));
    expect(await as(null, () => rows("select * from public.places_public where name = 'Hassan kiosk'"))).toHaveLength(0);
    expect(await fails(() => as(a, () => addPlace(a, 'Self approved', { status: 'visible' })))).toMatch(/row-level security/i);
    expect(await fails(() => as(a, () => addPlace(a, 'Bad spot', { lat: 95 })))).toMatch(/check/i);
    expect(await fails(() => as(a, () => addPlace(a, 'Call 01012345678')))).toMatch(/check/i);
    expect(await fails(() => as(a, () => addPlace(a, 'Odd kind', { kind: 'casino' })))).toMatch(/check/i);
  });

  it('accepts every kind of place the app offers, and still refuses others', async () => {
    const people = [await newUser(), await newUser()];
    const kinds = ['fawry', 'bank', 'office', 'post', 'police', 'supermarket', 'kiosk', 'bakery', 'pharmacy', 'copy', 'hardware', 'school', 'nursery', 'university', 'hospital', 'clinic', 'plumber', 'electrician', 'carpenter', 'hvac', 'mechanic', 'fuel'];
    // Two people share the work: one account may add at most 20 places a day.
    for (const [index, kind] of kinds.entries()) await as(people[index % 2], () => addPlace(people[index % 2], `Kind ${index}`, { kind }));
    expect(await rows('select kind from public.user_places order by kind')).toBeTruthy();
    expect(await fails(() => as(people[0], () => addPlace(people[0], 'Odd kind', { kind: 'nightclub' })))).toMatch(/check/i);
  });

  it('shows pending places to signed-in people so they can confirm, but not to visitors', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await as(a, () => addPlace(a, 'Pending pin'));
    expect(await as(b, () => rows("select * from public.places_pending where name = 'Pending pin'"))).toHaveLength(1);
    expect(await fails(() => as(null, () => rows('select * from public.places_pending')))).toMatch(/permission denied/i);
  });

  it('appears publicly after 3 different people confirm it, and an owner cannot confirm their own', async () => {
    const owner = await newUser();
    const friends = await Promise.all([1, 2, 3].map(newUser));
    await as(owner, () => addPlace(owner, 'Confirmed pin'));
    const id = await placeId('Confirmed pin');

    expect(await fails(() => as(owner, () => db.query('select public.confirm_place($1)', [id])))).toMatch(/your own/i);
    await as(friends[0], () => db.query('select public.confirm_place($1)', [id]));
    await as(friends[0], () => db.query('select public.confirm_place($1)', [id]));
    await as(friends[1], () => db.query('select public.confirm_place($1)', [id]));
    expect(await as(null, () => rows("select * from public.places_public where name = 'Confirmed pin'"))).toHaveLength(0);
    await as(friends[2], () => db.query('select public.confirm_place($1)', [id]));
    const seen = await as(null, () => rows<{ confirmations: string }>("select confirmations from public.places_public where name = 'Confirmed pin'"));
    expect(seen).toHaveLength(1);
    expect(Number(seen[0].confirmations)).toBe(3);
  });

  it('lets a moderator approve or reject, and a rejected place can no longer be confirmed or seen', async () => {
    const [a, b] = [await newUser(), await newUser()];
    const mod = await makeModerator();
    await as(a, () => addPlace(a, 'To approve'));
    await as(a, () => addPlace(a, 'To reject'));
    await as(mod, () => db.query("update public.user_places set status = 'visible' where name = 'To approve'"));
    await as(mod, () => db.query("update public.user_places set status = 'rejected' where name = 'To reject'"));
    expect(await as(null, () => rows("select * from public.places_public where name = 'To approve'"))).toHaveLength(1);
    expect(await as(null, () => rows("select * from public.places_public where name = 'To reject'"))).toHaveLength(0);
    const rejectedId = await placeId('To reject');
    expect(await fails(() => as(b, () => db.query('select public.confirm_place($1)', [rejectedId])))).toMatch(/No such place/);
    await as(a, () => db.query("update public.user_places set status = 'visible' where name = 'To reject'"));
    expect((await rows<{ status: string }>("select status from public.user_places where name = 'To reject'"))[0].status).toBe('rejected');
  });

  it('needs a signed-in person to confirm, and caps new places at 20 a day', async () => {
    const a = await newUser();
    expect(await fails(() => as(null, () => db.query('select public.confirm_place($1)', [newId()])))).toMatch(/permission denied/i);
    for (let i = 0; i < 20; i += 1) await as(a, () => addPlace(a, `Flood ${i}`));
    expect(await fails(() => as(a, () => addPlace(a, 'Flood 21')))).toMatch(/Too many places/);
  });
});

describe('reports', () => {
  const report = (id: string, target: string, reason = 'abuse') => db.query("insert into public.reports (reporter_id, target_type, target_id, reason) values ($1, 'story', $2, $3)", [id, target, reason]);

  it('lets anyone signed in report once per item, as themselves only', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await as(a, () => report(a, 'story-1'));
    expect(await fails(() => as(a, () => report(a, 'story-1')))).toMatch(/unique|duplicate/i);
    expect(await fails(() => as(a, () => report(b, 'story-2')))).toMatch(/row-level security/i);
    expect(await fails(() => as(a, () => report(a, 'story-3', 'because')))).toMatch(/check/i);
  });

  it('takes a report of a directory or OpenStreetMap listing, and still refuses unknown kinds of thing', async () => {
    const a = await newUser();
    const send = (type: string, target: string) => db.query("insert into public.reports (reporter_id, target_type, target_id, reason) values ($1, $2, $3, 'private-info')", [a, type, target]);
    await as(a, () => send('listing', 'dir-3407072978624018'));
    await as(a, () => send('listing', 'osm-node-7'));
    expect(await fails(() => as(a, () => send('shop', 'x')))).toMatch(/check/i);
  });

  it('is readable and resolvable only by a moderator', async () => {
    const [a, b] = [await newUser(), await newUser()];
    const mod = await makeModerator();
    await as(a, () => report(a, 'story-9'));
    expect(await as(b, () => rows('select * from public.reports'))).toHaveLength(0);
    expect((await as(mod, () => rows('select * from public.reports'))).length).toBeGreaterThan(0);
    await as(a, () => db.query('update public.reports set resolved_at = now()'));
    expect(await rows('select 1 from public.reports where resolved_at is not null')).toHaveLength(0);
    await as(mod, () => db.query('update public.reports set resolved_at = now()'));
    expect((await rows('select 1 from public.reports where resolved_at is not null')).length).toBeGreaterThan(0);
  });

  it('keeps the moderator list unreadable by app users', async () => {
    const a = await newUser();
    expect(await fails(() => as(a, () => rows('select * from public.moderators')))).toMatch(/permission denied/i);
  });
});

describe('profiles', () => {
  it('stores only the audience, and only for the owner', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await as(a, () => db.query("insert into public.profiles (id, audience) values ($1, 'tourist')", [a]));
    expect(await fails(() => as(a, () => db.query("insert into public.profiles (id, audience) values ($1, 'wizard')", [newId()])))).toMatch(/check|row-level/i);
    expect(await fails(() => as(b, () => db.query("insert into public.profiles (id, audience) values ($1, 'expat')", [a])))).toMatch(/row-level security/i);
    expect(await as(b, () => rows('select * from public.profiles'))).toHaveLength(0);
  });
});

describe('account deletion', () => {
  it('removes everything the account wrote and leaves everyone else alone', async () => {
    const [gone, kept] = [await newUser(), await newUser()];
    for (const u of [gone, kept]) {
      await as(u, () => db.query("insert into public.profiles (id, audience) values ($1, 'expat')", [u]));
      await as(u, () => checkIn(u, 'del-step'));
      await as(u, () => db.query("insert into public.place_ratings (account_id, place_id, stars) values ($1, 'osm-node-del', 4)", [u]));
      await as(u, () => db.query("insert into public.stories (account_id, goal, institution, area, month, steps, outcome) values ($1, 'Del goal', 'Inst', 'Area', '2026-11', 'Steps', 'done')", [u]));
      await as(u, () => db.query("insert into public.user_places (account_id, kind, name, lat, lng) values ($1, 'bank', $2, 30, 31)", [u, u === gone ? 'Gone place' : 'Kept place']));
      await as(u, () => db.query("insert into public.reports (reporter_id, target_type, target_id, reason) values ($1, 'place', 'x', 'spam')", [u]));
    }
    await as(gone, () => db.query('select public.delete_my_account()'));

    for (const table of ['profiles', 'check_ins', 'place_ratings', 'stories', 'user_places', 'reports']) {
      const column = table === 'profiles' ? 'id' : table === 'reports' ? 'reporter_id' : 'account_id';
      expect(await rows(`select 1 from public.${table} where ${column} = $1`, [gone])).toHaveLength(0);
      expect((await rows(`select 1 from public.${table} where ${column} = $1`, [kept])).length).toBeGreaterThan(0);
    }
    expect(await rows('select 1 from auth.users where id = $1', [gone])).toHaveLength(0);
    expect(await rows('select 1 from auth.users where id = $1', [kept])).toHaveLength(1);
  });

  it('also removes confirmations the account made, and a visitor cannot call it', async () => {
    const [owner, helper] = [await newUser(), await newUser()];
    await as(owner, () => db.query("insert into public.user_places (account_id, kind, name, lat, lng) values ($1, 'copy', 'Conf place', 30, 31)", [owner]));
    const id = (await rows<{ id: string }>("select id from public.user_places where name = 'Conf place'"))[0].id;
    await as(helper, () => db.query('select public.confirm_place($1)', [id]));
    await as(helper, () => db.query('select public.delete_my_account()'));
    expect(await rows('select 1 from public.place_confirmations where account_id = $1', [helper])).toHaveLength(0);
    expect(await fails(() => as(null, () => db.query('select public.delete_my_account()')))).toMatch(/permission denied/i);
  });
});

describe('banning an abusive author', () => {
  const addStory = (id: string, goal: string) =>
    db.query("insert into public.stories (account_id, goal, institution, area, month, steps, outcome) values ($1, $2, 'Inst', 'Area', '2026-11', 'Steps', 'done')", [id, goal]);
  const addPlace = (id: string, name: string) => db.query("insert into public.user_places (account_id, kind, name, lat, lng) values ($1, 'bank', $2, 30, 31)", [id, name]);
  const idOf = async (table: 'stories' | 'user_places', column: string, value: string) => (await rows<{ id: string }>(`select id from public.${table} where ${column} = $1`, [value]))[0].id;
  const ban = (mod: string, type: string, target: string, why = 'abuse', remove = false) => as(mod, () => db.query('select public.ban_author($1, $2, $3, $4)', [type, target, why, remove]));

  it('lets only a moderator ban, and nobody else see the list', async () => {
    const [author, other] = [await newUser(), await newUser()];
    await as(author, () => addStory(author, 'Ban me not'));
    const storyId = await idOf('stories', 'goal', 'Ban me not');
    expect(await fails(() => as(other, () => db.query("select public.ban_author('story', $1, 'x', false)", [storyId])))).toMatch(/Moderators only/);
    expect(await fails(() => as(null, () => db.query("select public.ban_author('story', $1, 'x', false)", [storyId])))).toMatch(/permission denied/i);
    expect(await as(other, () => rows('select * from public.banned_accounts'))).toHaveLength(0);
    expect(await fails(() => as(other, () => db.query('select public.is_banned()')))).toBe('');
  });

  it('stops a banned account from writing anything, in every table, and confirming', async () => {
    const [author, owner] = [await newUser(), await newUser()];
    const mod = await makeModerator();
    await as(author, () => addStory(author, 'Abusive story'));
    await as(owner, () => addPlace(owner, 'Somebody place'));
    const placeId = await idOf('user_places', 'name', 'Somebody place');
    await ban(mod, 'story', await idOf('stories', 'goal', 'Abusive story'));

    expect(await fails(() => as(author, () => addStory(author, 'Another')))).toMatch(/row-level security/i);
    expect(await fails(() => as(author, () => checkIn(author, 'banned-step')))).toMatch(/row-level security/i);
    expect(await fails(() => as(author, () => db.query("insert into public.place_ratings (account_id, place_id, stars) values ($1, 'osm-node-1', 5)", [author])))).toMatch(/row-level security/i);
    expect(await fails(() => as(author, () => addPlace(author, 'Banned place')))).toMatch(/row-level security/i);
    expect(await fails(() => as(author, () => db.query("insert into public.reports (reporter_id, target_type, target_id, reason) values ($1, 'story', 'x', 'spam')", [author])))).toMatch(/row-level security/i);
    expect(await fails(() => as(author, () => db.query('select public.confirm_place($1)', [placeId])))).toMatch(/cannot add to Ma/);
  });

  it('stops a banned account from changing what it already wrote, but not from reading or deleting', async () => {
    const author = await newUser();
    const mod = await makeModerator();
    await as(author, () => checkIn(author, 'kept-step'));
    await as(author, () => addStory(author, 'Before the ban'));
    await ban(mod, 'story', await idOf('stories', 'goal', 'Before the ban'));
    expect(await fails(() => as(author, () => db.query("update public.check_ins set stance = 'different' where step_id = 'kept-step'")))).toMatch(/row-level security/i);
    expect((await rows<{ stance: string }>("select stance from public.check_ins where account_id = $1 and step_id = 'kept-step'", [author]))[0].stance).toBe('same');
    expect(await as(author, () => rows('select * from public.check_ins'))).toHaveLength(1);
    await as(author, () => db.query('select public.delete_my_account()'));
    expect(await rows('select 1 from auth.users where id = $1', [author])).toHaveLength(0);
    expect(await rows('select 1 from public.banned_accounts where account_id = $1', [author])).toHaveLength(0);
  });

  it('rejects what is still waiting, and published work only when asked', async () => {
    const [soft, hard] = [await newUser(), await newUser()];
    const mod = await makeModerator();
    for (const [person, tag] of [[soft, 'Soft'], [hard, 'Hard']] as const) {
      await as(person, () => addStory(person, `${tag} held`));
      await as(person, () => addStory(person, `${tag} published`));
      await as(person, () => addPlace(person, `${tag} pending`));
      await as(person, () => addPlace(person, `${tag} visible`));
      await as(mod, () => db.query('update public.stories set status = $2 where goal = $1', [`${tag} published`, 'published']));
      await as(mod, () => db.query('update public.user_places set status = $2 where name = $1', [`${tag} visible`, 'visible']));
    }
    await ban(mod, 'story', await idOf('stories', 'goal', 'Soft held'), 'spam', false);
    await ban(mod, 'place', await idOf('user_places', 'name', 'Hard pending'), 'abuse', true);

    const status = async (table: string, column: string, value: string) => (await rows<{ status: string }>(`select status from public.${table} where ${column} = $1`, [value]))[0].status;
    expect([await status('stories', 'goal', 'Soft held'), await status('stories', 'goal', 'Soft published'), await status('user_places', 'name', 'Soft pending'), await status('user_places', 'name', 'Soft visible')]).toEqual(['rejected', 'published', 'rejected', 'visible']);
    expect([await status('stories', 'goal', 'Hard held'), await status('stories', 'goal', 'Hard published'), await status('user_places', 'name', 'Hard pending'), await status('user_places', 'name', 'Hard visible')]).toEqual(['rejected', 'rejected', 'rejected', 'rejected']);
    expect((await rows<{ moderator_note: string }>("select moderator_note from public.stories where goal = 'Soft held'"))[0].moderator_note).toBe('Author banned');
  });

  it('refuses to ban a moderator, an unknown item or an unknown kind, and a repeat ban changes nothing', async () => {
    const author = await newUser();
    const [mod, otherMod] = [await makeModerator(), await makeModerator()];
    await as(otherMod, () => addStory(otherMod, 'A moderators story'));
    await as(author, () => addStory(author, 'Twice banned'));
    const moderatorStoryId = await idOf('stories', 'goal', 'A moderators story');
    expect(await fails(() => ban(mod, 'story', moderatorStoryId))).toMatch(/cannot be banned/);
    expect(await fails(() => ban(mod, 'story', newId()))).toMatch(/No such item/);
    expect(await fails(() => ban(mod, 'user', newId()))).toMatch(/Unknown target/);
    const id = await idOf('stories', 'goal', 'Twice banned');
    await ban(mod, 'story', id, 'first');
    await ban(mod, 'story', id, 'second');
    const list = await rows<{ reason: string }>('select reason from public.banned_accounts where account_id = $1', [author]);
    expect(list).toEqual([{ reason: 'first' }]);
  });

  it('lets a moderator read the list and unban, after which the account can write again', async () => {
    const author = await newUser();
    const mod = await makeModerator();
    await as(author, () => addStory(author, 'Second chance'));
    await ban(mod, 'story', await idOf('stories', 'goal', 'Second chance'));
    expect(await as(mod, () => rows('select * from public.banned_accounts where account_id = $1', [author]))).toHaveLength(1);
    expect(await fails(() => as(author, () => addStory(author, 'Blocked')))).toMatch(/row-level security/i);
    await as(mod, () => db.query('delete from public.banned_accounts where account_id = $1', [author]));
    expect(await fails(() => as(author, () => addStory(author, 'Allowed again')))).toBe('');
  });

  it('does not let an ordinary account remove its own ban', async () => {
    const author = await newUser();
    const mod = await makeModerator();
    await as(author, () => addStory(author, 'Cannot unban'));
    await ban(mod, 'story', await idOf('stories', 'goal', 'Cannot unban'));
    await as(author, () => db.query('delete from public.banned_accounts'));
    expect(await rows('select 1 from public.banned_accounts where account_id = $1', [author])).toHaveLength(1);
  });
});

describe('only established accounts count', () => {
  const step = (id: string, procedure: string) => db.query("insert into public.check_ins (account_id, procedure_id, step_id, stance) values ($1, $2, 's', 'same')", [id, procedure]);
  const visible = async (procedure: string) => (await as(null, () => rows(`select * from public.check_ins_public where procedure_id = $1`, [procedure]))).length;

  it('counts check-ins from accounts with a confirmed email and at least 2 days of age, and no others', async () => {
    const old = await Promise.all([1, 2, 3, 4, 5].map(() => newAccount()));
    for (const u of old) await as(u, () => step(u, 'trust-all-old'));
    expect(await visible('trust-all-old')).toBe(5);

    const four = await Promise.all([1, 2, 3, 4].map(() => newAccount()));
    const fresh = await newAccount({ ageDays: 1 });
    for (const u of [...four, fresh]) await as(u, () => step(u, 'trust-one-fresh'));
    expect(await visible('trust-one-fresh')).toBe(0);

    const unconfirmed = await newAccount({ confirmed: false });
    const four2 = await Promise.all([1, 2, 3, 4].map(() => newAccount()));
    for (const u of [...four2, unconfirmed]) await as(u, () => step(u, 'trust-one-unconfirmed'));
    expect(await visible('trust-one-unconfirmed')).toBe(0);
  });

  it('lets a new account still write and read its own check-in, which simply does not count yet', async () => {
    const fresh = await newAccount({ ageDays: 0 });
    await as(fresh, () => step(fresh, 'trust-own'));
    expect(await as(fresh, () => rows("select * from public.check_ins where procedure_id = 'trust-own'"))).toHaveLength(1);
  });

  it('counts place ratings the same way', async () => {
    const rate = (id: string, place: string) => db.query('insert into public.place_ratings (account_id, place_id, stars) values ($1, $2, 4)', [id, place]);
    const eligible = await Promise.all([1, 2, 3, 4].map(() => newAccount()));
    const fresh = await newAccount({ ageDays: 1 });
    for (const u of [...eligible, fresh]) await as(u, () => rate(u, 'osm-node-trust'));
    expect(await as(null, () => rows("select * from public.place_ratings_public where place_id = 'osm-node-trust'"))).toHaveLength(0);
    const fifth = await newAccount();
    await as(fifth, () => rate(fifth, 'osm-node-trust'));
    expect(await as(null, () => rows("select * from public.place_ratings_public where place_id = 'osm-node-trust'"))).toHaveLength(5);
  });

  it('counts confirmations of a place the same way: 3 established accounts show it, 3 fresh ones do not', async () => {
    const owner = await newUser();
    const add = (name: string) => as(owner, () => db.query("insert into public.user_places (account_id, kind, name, lat, lng) values ($1, 'bank', $2, 30, 31)", [owner, name]));
    await add('Fresh confirmed');
    await add('Mixed confirmed');
    await add('Old confirmed');
    const idOf = async (name: string) => (await rows<{ id: string }>('select id from public.user_places where name = $1', [name]))[0].id;
    const confirm = (u: string, id: string) => as(u, () => db.query('select public.confirm_place($1)', [id]));
    const freshOnes = await Promise.all([1, 2, 3].map(() => newAccount({ ageDays: 0 })));
    for (const u of freshOnes) await confirm(u, await idOf('Fresh confirmed'));
    const two = await Promise.all([1, 2].map(() => newAccount()));
    for (const u of [...two, await newAccount({ ageDays: 1 })]) await confirm(u, await idOf('Mixed confirmed'));
    const three = await Promise.all([1, 2, 3].map(() => newAccount()));
    for (const u of three) await confirm(u, await idOf('Old confirmed'));
    const shown = async (name: string) => (await as(null, () => rows('select * from public.places_public where name = $1', [name]))).length;
    expect([await shown('Fresh confirmed'), await shown('Mixed confirmed'), await shown('Old confirmed')]).toEqual([0, 0, 1]);
  });

  it('keeps the helper view closed to everyone but the database', async () => {
    const a = await newUser();
    expect(await fails(() => as(a, () => rows('select * from public.eligible_accounts')))).toMatch(/permission denied/i);
    expect(await fails(() => as(null, () => rows('select * from public.eligible_accounts')))).toMatch(/permission denied/i);
  });
});

describe('reports hide content before a moderator reads it', () => {
  const published = async (goal: string) => {
    const author = await newUser();
    const mod = await makeModerator();
    await as(author, () => db.query("insert into public.stories (account_id, goal, institution, area, month, steps, outcome) values ($1, $2, 'Inst', 'Area', '2026-11', 'Steps', 'done')", [author, goal]));
    await as(mod, () => db.query("update public.stories set status = 'published' where goal = $1", [goal]));
    return { id: (await rows<{ id: string }>('select id from public.stories where goal = $1', [goal]))[0].id, mod };
  };
  const reportBy = (u: string, type: string, target: string) => as(u, () => db.query("insert into public.reports (reporter_id, target_type, target_id, reason) values ($1, $2, $3, 'abuse')", [u, type, target]));
  const shown = async (goal: string) => (await as(null, () => rows('select * from public.stories_public where goal = $1', [goal]))).length;

  it('keeps a story up with 2 reports, hides it at 3 different established reporters, and brings it back when the reports are resolved', async () => {
    const { id, mod } = await published('Held by reports');
    const reporters = await Promise.all([1, 2, 3].map(() => newAccount()));
    await reportBy(reporters[0], 'story', id);
    await reportBy(reporters[1], 'story', id);
    expect(await shown('Held by reports')).toBe(1);
    await reportBy(reporters[2], 'story', id);
    expect(await shown('Held by reports')).toBe(0);
    await as(mod, () => db.query("update public.reports set resolved_at = now() where target_id = $1", [id]));
    expect(await shown('Held by reports')).toBe(1);
  });

  it('does not let fresh or unconfirmed accounts hide content by mass-reporting', async () => {
    const { id } = await published('Griefed story');
    const fakes = [await newAccount({ ageDays: 0 }), await newAccount({ ageDays: 1 }), await newAccount({ confirmed: false }), await newAccount({ ageDays: 0 })];
    for (const u of fakes) await reportBy(u, 'story', id);
    expect(await shown('Griefed story')).toBe(1);
  });

  it('holds a place the same way, in both the public and the waiting views', async () => {
    const owner = await newUser();
    await as(owner, () => db.query("insert into public.user_places (account_id, kind, name, lat, lng) values ($1, 'copy', 'Reported place', 30, 31)", [owner]));
    const mod = await makeModerator();
    await as(mod, () => db.query("update public.user_places set status = 'visible' where name = 'Reported place'"));
    const id = (await rows<{ id: string }>("select id from public.user_places where name = 'Reported place'"))[0].id;
    expect(await as(null, () => rows("select * from public.places_public where name = 'Reported place'"))).toHaveLength(1);
    for (const u of await Promise.all([1, 2, 3].map(() => newAccount()))) await reportBy(u, 'place', id);
    expect(await as(null, () => rows("select * from public.places_public where name = 'Reported place'"))).toHaveLength(0);

    await as(owner, () => db.query("insert into public.user_places (account_id, kind, name, lat, lng) values ($1, 'copy', 'Reported pending', 30, 31)", [owner]));
    const pendingId = (await rows<{ id: string }>("select id from public.user_places where name = 'Reported pending'"))[0].id;
    const viewer = await newUser();
    expect(await as(viewer, () => rows("select * from public.places_pending where name = 'Reported pending'"))).toHaveLength(1);
    for (const u of await Promise.all([1, 2, 3].map(() => newAccount()))) await reportBy(u, 'place', pendingId);
    expect(await as(viewer, () => rows("select * from public.places_pending where name = 'Reported pending'"))).toHaveLength(0);
  });
});

describe('a cap on confirmations', () => {
  it('lets one account confirm 30 places a day and no more', async () => {
    const owners = [await newUser(), await newUser()];
    const ids: string[] = [];
    for (let i = 0; i < 31; i += 1) {
      const owner = owners[i % 2];
      await as(owner, () => db.query("insert into public.user_places (account_id, kind, name, lat, lng) values ($1, 'fawry', $2, 30, 31)", [owner, `Cap place ${i}`]));
      ids.push((await rows<{ id: string }>('select id from public.user_places where name = $1', [`Cap place ${i}`]))[0].id);
    }
    const confirmer = await newUser();
    for (let i = 0; i < 30; i += 1) await as(confirmer, () => db.query('select public.confirm_place($1)', [ids[i]]));
    expect(await fails(() => as(confirmer, () => db.query('select public.confirm_place($1)', [ids[30]])))).toMatch(/Too many confirmations/);
  });
});

describe('the shared rate limit', () => {
  const hit = (bucket: string, limit = 3, seconds = 60) => as(null, async () => (await db.query<{ hit_rate_limit: boolean }>('select public.hit_rate_limit($1, $2, $3)', [bucket, limit, seconds])).rows[0].hit_rate_limit);

  it('allows up to the limit in a window, then refuses, with each bucket counted on its own', async () => {
    expect([await hit('rl-a'), await hit('rl-a'), await hit('rl-a'), await hit('rl-a')]).toEqual([true, true, true, false]);
    expect(await hit('rl-b')).toBe(true);
  });

  it('forgets hits once the window has passed', async () => {
    await hit('rl-window', 1, 60);
    expect(await hit('rl-window', 1, 60)).toBe(false);
    await db.query("update public.rate_limit_hits set at = now() - interval '2 minutes' where bucket = 'rl-window'");
    expect(await hit('rl-window', 1, 60)).toBe(true);
  });

  it('refuses nonsense limits and names, and keeps the table closed to visitors and accounts', async () => {
    for (const [bucket, limit, seconds] of [['', 3, 60], ['x'.repeat(121), 3, 60], ['ok', 0, 60], ['ok', 100001, 60], ['ok', 3, 0], ['ok', 3, 86401]] as const) {
      expect(await fails(() => hit(bucket, limit, seconds))).toMatch(/Bad limit/);
    }
    const a = await newUser();
    expect(await fails(() => as(null, () => rows('select * from public.rate_limit_hits')))).toMatch(/permission denied/i);
    expect(await fails(() => as(a, () => rows('select * from public.rate_limit_hits')))).toMatch(/permission denied/i);
    expect(await fails(() => as(a, () => db.query('insert into public.rate_limit_hits (bucket) values ($1)', ['sneaky'])))).toMatch(/permission denied/i);
  });
});

describe('blocking a person', () => {
  /** A published story by `author`, anonymous unless a first name is given. Returns its id. */
  async function publishedStory(author: string, goal: string, firstName: string | null = null): Promise<string> {
    await db.query(
      "insert into public.stories (account_id, goal, institution, area, month, steps, outcome, status, display, first_name) values ($1, $2, 'I', 'A', '2026-11', 'S', 'done', 'published', $3, $4)",
      [author, goal, firstName ? 'first-name' : 'anonymous', firstName]);
    return (await rows<{ id: string }>('select id from public.stories where goal = $1', [goal]))[0].id;
  }
  const sees = async (viewer: string | null, goal: string) => (await as(viewer, () => rows('select 1 from public.stories_public where goal = $1', [goal]))).length === 1;
  const block = (viewer: string, type: string, id: string) => as(viewer, () => db.query('select public.block_author($1, $2)', [type, id]));

  async function addedPlace(owner: string, name: string): Promise<string> {
    await db.query("insert into public.user_places (account_id, kind, name, lat, lng, status) values ($1, 'copy', $2, 30, 31, 'visible')", [owner, name]);
    return (await rows<{ id: string }>('select id from public.user_places where name = $1', [name]))[0].id;
  }
  const seesPlace = async (viewer: string | null, name: string, view = 'places_public') => (await as(viewer, () => rows(`select 1 from public.${view} where name = $1`, [name]))).length === 1;

  it('hides the author’s anonymous stories and added places from the person who blocked, and from nobody else', async () => {
    const [author, other, viewer, bystander] = [await newUser(), await newUser(), await newUser(), await newUser()];
    const id = await publishedStory(author, 'Block A1');
    await publishedStory(author, 'Block A2');
    await publishedStory(other, 'Block other');
    await addedPlace(author, 'Block place');
    await db.query("insert into public.user_places (account_id, kind, name, lat, lng) values ($1, 'copy', 'Block waiting', 30, 31)", [author]);

    await block(viewer, 'story', id);

    expect([await sees(viewer, 'Block A1'), await sees(viewer, 'Block A2'), await sees(viewer, 'Block other')]).toEqual([false, false, true]);
    expect(await seesPlace(viewer, 'Block place')).toBe(false);
    expect(await seesPlace(viewer, 'Block waiting', 'places_pending')).toBe(false);
    expect([await sees(bystander, 'Block A1'), await sees(null, 'Block A1'), await sees(author, 'Block A1')]).toEqual([true, true, true]);
    expect(await seesPlace(bystander, 'Block place')).toBe(true);
  });

  it('never ties an anonymous story to the same author’s named ones, in either direction', async () => {
    const [author, viewerOne, viewerTwo] = [await newUser(), await newUser(), await newUser()];
    const anonymous = await publishedStory(author, 'Tie anonymous');
    const named = await publishedStory(author, 'Tie named', 'Sara');
    await addedPlace(author, 'Tie place');

    await block(viewerOne, 'story', anonymous);
    expect([await sees(viewerOne, 'Tie anonymous'), await sees(viewerOne, 'Tie named')]).toEqual([false, true]);

    await block(viewerTwo, 'story', named);
    expect([await sees(viewerTwo, 'Tie anonymous'), await sees(viewerTwo, 'Tie named')]).toEqual([true, false]);
    expect(await seesPlace(viewerTwo, 'Tie place')).toBe(true);
  });

  it('can start from an added place, which counts as anonymous', async () => {
    const [author, viewer] = [await newUser(), await newUser()];
    await publishedStory(author, 'From place story');
    const place = await addedPlace(author, 'From place');
    await block(viewer, 'place', place);
    expect([await seesPlace(viewer, 'From place'), await sees(viewer, 'From place story')]).toEqual([false, false]);
  });

  it('lists a person’s own blocks without any account id, and lets only them undo one', async () => {
    const [author, viewer, stranger] = [await newUser(), await newUser(), await newUser()];
    const id = await publishedStory(author, 'Undo me please');
    await block(viewer, 'story', id);
    await block(viewer, 'story', id);

    const mine = await as(viewer, () => rows<Record<string, unknown>>('select * from public.my_blocks'));
    expect(mine).toHaveLength(1);
    expect(Object.keys(mine[0]).sort()).toEqual(['created_at', 'id', 'label']);
    expect(mine[0].label).toBe('Undo me please');
    expect(await as(stranger, () => rows('select * from public.my_blocks'))).toHaveLength(0);
    expect(await fails(() => as(viewer, () => rows('select * from public.blocked_accounts')))).toMatch(/permission denied/i);

    await as(stranger, () => db.query('select public.unblock_author($1)', [mine[0].id]));
    expect(await sees(viewer, 'Undo me please')).toBe(false);
    await as(viewer, () => db.query('select public.unblock_author($1)', [mine[0].id]));
    expect(await sees(viewer, 'Undo me please')).toBe(true);
  });

  it('refuses visitors, yourself, things that are not shown, and unknown targets', async () => {
    const [author, viewer] = [await newUser(), await newUser()];
    const id = await publishedStory(author, 'Refusals');
    await db.query("insert into public.stories (account_id, goal, institution, area, month, steps, outcome) values ($1, 'Refusals held', 'I', 'A', '2026-11', 'S', 'done')", [author]);
    const held = (await rows<{ id: string }>("select id from public.stories where goal = 'Refusals held'"))[0].id;

    expect(await fails(() => as(null, () => db.query('select public.block_author($1, $2)', ['story', id])))).toMatch(/permission denied/i);
    expect(await fails(() => block(author, 'story', id))).toMatch(/yourself/i);
    expect(await fails(() => block(viewer, 'story', held))).toMatch(/No such item/i);
    expect(await fails(() => block(viewer, 'listing', id))).toMatch(/Unknown target/i);
  });

  it('forgets blocks when either account is deleted', async () => {
    const [author, viewer] = [await newUser(), await newUser()];
    await block(viewer, 'story', await publishedStory(author, 'Cascade block'));
    await as(viewer, () => db.query('select public.delete_my_account()'));
    expect(await rows('select 1 from public.blocked_accounts where blocker_id = $1', [viewer])).toHaveLength(0);
  });
});

describe('the list of people who signed up', () => {
  const list = (person: string | null) => as(person, () => rows<{ name: string | null; email: string | null; total: string | number }>('select * from public.list_accounts()'));

  it('gives a moderator names, emails and the full count', async () => {
    const mod = await makeModerator();
    const person = await newUser();
    await db.query(`update auth.users set email = 'nour@example.com', raw_user_meta_data = '{"full_name":"Nour Hassan"}' where id = $1`, [person]);
    const found = await list(mod);
    expect(found).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'Nour Hassan', email: 'nour@example.com' })]));
    const everyone = await rows('select 1 from auth.users');
    expect(Number(found[0].total)).toBe(everyone.length);
  });

  it('gives anyone else nothing, and visitors may not even ask', async () => {
    expect(await list(await newUser())).toEqual([]);
    expect(await fails(() => list(null))).toMatch(/permission denied/i);
  });
});


describe('Plus passes and the free AI question', () => {
  const asServer = async <T>(run: () => Promise<T>): Promise<T> => { await db.exec('set role service_role'); try { return await run(); } finally { await db.exec('reset role'); } };
  const order = async (account: string, pass = 'month', minor = 25000) => (await rows<{ id: string }>("insert into public.plus_orders (account_id, pass, amount_minor, currency) values ($1, $2, $3, 'EGP') returning id", [account, pass, minor]))[0].id;
  const grant = (id: string, transaction = `tx-${id}`) => asServer(async () => (await rows<{ grant_plus: boolean }>('select public.grant_plus($1, $2)', [id, transaction]))[0].grant_plus);
  const until = (person: string) => as(person, async () => (await rows<{ plus_until: Date | null }>('select public.plus_until()'))[0].plus_until);
  const use = (person: string | null, free = 1) => as(person, async () => (await rows<{ use_ai_question: string }>('select public.use_ai_question($1)', [free]))[0].use_ai_question);

  it('gives one free question a day, then says the limit is reached', async () => {
    const a = await newUser();
    expect(await use(a)).toBe('free');
    expect(await use(a)).toBe('limit');
    expect(await use(a)).toBe('limit');
    expect(await use(a, 3)).toBe('free');
  });

  it('counts each person on their own, and a free allowance of 0 allows none', async () => {
    const [a, b] = [await newUser(), await newUser()];
    expect(await use(a)).toBe('free');
    expect(await use(b)).toBe('free');
    expect(await use(b, 0)).toBe('limit');
  });

  it('refuses a signed-out caller', async () => {
    expect(await fails(() => use(null))).toMatch(/permission denied|Sign in first/i);
  });

  it('lets Plus ask without limit and without counting', async () => {
    const a = await newUser();
    await grant(await order(a));
    for (let i = 0; i < 4; i += 1) expect(await use(a)).toBe('plus');
    expect(await rows('select 1 from public.ai_usage where account_id = $1', [a])).toHaveLength(0);
  });

  it('starts Plus on a confirmed payment, once, and adds time when bought again', async () => {
    const a = await newUser();
    expect(await until(a)).toBeNull();
    const first = await order(a, 'month');
    expect(await grant(first)).toBe(true);
    expect(await grant(first)).toBe(false);
    const ends = (await until(a))!.getTime();
    expect(ends).toBeGreaterThan(Date.now() + 27 * 86_400_000);
    expect(ends).toBeLessThan(Date.now() + 32 * 86_400_000);
    await grant(await order(a, 'year', 195000));
    expect((await until(a))!.getTime()).toBeGreaterThan(ends + 360 * 86_400_000);
  });

  it('takes the time back on a refund, once', async () => {
    const a = await newUser();
    const id = await order(a, 'month');
    await grant(id);
    expect(await asServer(async () => (await rows<{ refund_plus: boolean }>('select public.refund_plus($1)', [id]))[0].refund_plus)).toBe(true);
    expect(await asServer(async () => (await rows<{ refund_plus: boolean }>('select public.refund_plus($1)', [id]))[0].refund_plus)).toBe(false);
    expect(await until(a)).toBeNull();
    expect(await use(a)).toBe('free');
  });

  it('lets a person see only their own Plus, and neither grant it nor read orders', async () => {
    const [a, b] = [await newUser(), await newUser()];
    await grant(await order(a));
    expect(await until(b)).toBeNull();
    expect(await fails(() => as(b, () => db.query('select public.grant_plus($1, $2)', [newId(), 'x'])))).toMatch(/permission denied/i);
    expect(await fails(() => as(b, () => db.query('select * from public.plus_orders')))).toMatch(/permission denied/i);
    expect(await fails(() => as(b, () => db.query("insert into public.plus_access (account_id, ends_at) values ($1, now() + interval '1 year')", [b])))).toMatch(/permission denied/i);
    expect(await fails(() => as(null, () => db.query('select public.plus_until()')))).toMatch(/permission denied/i);
  });

  it('shows paid orders and the totals to a moderator only', async () => {
    const [a, mod, other] = [await newUser(), await makeModerator(), await newUser()];
    await db.query("delete from public.plus_orders");
    await db.query("delete from public.plus_access");
    await grant(await order(a, 'year', 195000));
    await order(a, 'month');
    const list = (person: string) => as(person, () => rows<{ pass: string; status: string; active_now: string; revenue_minor: string; total: string }>('select * from public.list_plus_orders()'));
    const seen = await list(mod);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ pass: 'year', status: 'paid', active_now: 1, revenue_minor: 195000, total: 1 });
    expect(await list(other)).toHaveLength(0);
  });

  it('lists everyone with Plus running, paid or by code, to a moderator only', async () => {
    const [buyer, guest, ended, mod, other] = [await newUser(), await newUser(), await newUser(), await makeModerator(), await newUser()];
    await db.query('delete from public.plus_orders');
    await db.query('delete from public.plus_access');
    await grant(await order(buyer));
    await db.query("insert into public.promo_codes (code, days, max_uses) values ('LISTTEST', 7, 5)");
    await as(guest, () => db.query("select public.redeem_promo('LISTTEST')"));
    await db.query("insert into public.plus_access (account_id, ends_at) values ($1, now() - interval '1 day')", [ended]);
    const list = (person: string) => as(person, () => rows<{ account_id: string; paid: boolean; code: string | null }>('select * from public.list_plus_people()'));
    const seen = await list(mod);
    expect(seen.map(row => [row.account_id, row.paid, row.code]).sort()).toEqual([[buyer, true, null], [guest, false, 'LISTTEST']].sort());
    expect(await list(other)).toHaveLength(0);
    expect(await fails(() => as(null, () => db.query('select * from public.list_plus_people()')))).toMatch(/permission denied/i);
  });

  it('refuses another currency and keeps the sales record when the account is deleted', async () => {
    const a = await newUser();
    expect(await fails(() => db.query("insert into public.plus_orders (account_id, pass, amount_minor, currency) values ($1, 'month', 25000, 'USD')", [a]))).toMatch(/check constraint/i);
    const id = await order(a);
    await grant(id);
    await db.query('delete from auth.users where id = $1', [a]);
    expect(await rows('select account_id, status from public.plus_orders where id = $1', [id])).toEqual([{ account_id: null, status: 'paid' }]);
  });
});

