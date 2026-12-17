import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { computeConsensus } from '@/features/consensus/consensus';
import { summarizeCosts } from '@/features/costs/costs';
import { emptyDraft, type ShareDraft } from '@/features/share/draft';
import { createSupabasePeople, mapCheckIns, mapPlaces, mapRatings, mapStories } from './people';

/** A query that records every call and resolves to a fixed result, whichever way it is chained. */
function query(result: { data?: unknown; error?: { code?: string } | null }) {
  const calls: [string, unknown[]][] = [];
  const q: Record<string, unknown> = {
    then: (resolve: (value: unknown) => unknown) => resolve({ data: result.data ?? null, error: result.error ?? null }),
  };
  for (const name of ['select', 'eq', 'in', 'gte', 'lte', 'order', 'limit', 'insert', 'upsert']) q[name] = (...args: unknown[]) => { calls.push([name, args]); return q; };
  return { q, calls };
}

function setup(over: { userId?: string | null; tables?: Record<string, { data?: unknown; error?: { code?: string } | null }>; rpcError?: boolean } = {}) {
  const queries: Record<string, ReturnType<typeof query>[]> = {};
  const from = vi.fn((table: string) => {
    const made = query(over.tables?.[table] ?? { data: [] });
    (queries[table] ??= []).push(made);
    return made.q;
  });
  const rpc = vi.fn().mockResolvedValue({ error: over.rpcError ? new Error('rpc') : null });
  const people = createSupabasePeople({ from, rpc } as unknown as SupabaseClient, async () => (over.userId === undefined ? 'u1' : over.userId));
  return { people, queries, rpc, from };
}
const last = (list: ReturnType<typeof query>[] | undefined) => list![list!.length - 1];
const called = (made: ReturnType<typeof query>, name: string) => made.calls.filter(([n]) => n === name).map(([, args]) => args);

const rowFor = (id: string, stance: string, cost: number | null = null, at = '2026-11-25T10:00:00Z') => ({ id, step_id: 'sign-in', stance, cost, institution: 'unspecified', area: 'unspecified', at });

describe('mapCheckIns', () => {
  it('groups rows by step and feeds the agreement and cost logic', () => {
    const rows = ['a', 'b', 'c', 'd', 'e'].map((id, index) => rowFor(id, index < 4 ? 'same' : 'different', 40 + index * 10));
    const byStep = mapCheckIns(rows);
    expect(Object.keys(byStep)).toEqual(['sign-in']);
    const now = new Date('2026-12-01T10:00:00Z');
    expect(computeConsensus(byStep['sign-in'].observations, {}, now)).toMatchObject({ status: 'agreed', same: 4, different: 1 });
    expect(summarizeCosts(byStep['sign-in'].costs, {}, now)).toMatchObject({ status: 'reported', n: 5, median: 60 });
  });

  it('skips unknown stances and rows with no step, and rows with no cost add no cost report', () => {
    const byStep = mapCheckIns([rowFor('a', 'maybe'), { ...rowFor('b', 'same'), step_id: '' }, rowFor('c', 'same', null)]);
    expect(byStep['sign-in'].observations).toHaveLength(1);
    expect(byStep['sign-in'].costs).toEqual([]);
  });

  it('reads a cost the database returns as text', () => {
    expect(mapCheckIns([rowFor('a', 'same', '45.50' as unknown as number)])['sign-in'].costs[0].amountEgp).toBe(45.5);
  });
});

describe('mapStories, mapRatings and mapPlaces', () => {
  it('maps a published story, keeps a first name only when given, and drops rows with a bad outcome', () => {
    const base = { id: 's1', procedure_id: 'poa', goal: 'G', institution: 'I', area: 'A', month: '2026-11', steps: 'S', requirements: '', unexpected: '', advice: '', cost: '25', created_at: '2026-11-30T10:00:00Z' };
    const stories = mapStories([{ ...base, outcome: 'done', first_name: 'Sara' }, { ...base, id: 's2', outcome: 'done', first_name: null }, { ...base, id: 's3', outcome: 'great' }]);
    expect(stories.map(s => [s.id, s.firstName, s.cost])).toEqual([['s1', 'Sara', 25], ['s2', null, 25]]);
  });

  it('maps ratings and drops incomplete rows', () => {
    expect(mapRatings([{ id: 'r1', place_id: 'osm-node-1', stars: 4, at: '2026-11-20T10:00:00Z' }, { id: '', place_id: 'x', stars: 3 }, { id: 'r3', place_id: 'y', stars: null }])).toEqual([{ accountId: 'r1', placeId: 'osm-node-1', stars: 4, at: '2026-11-20T10:00:00Z' }]);
  });

  it('maps shared places with a prefixed id, the right language for the name, and the pending flag', () => {
    const places = mapPlaces([{ id: 'p1', kind: 'fawry', name: 'Hassan kiosk', lat: 30.04, lng: 31.23, confirmations: 2 }, { id: 'p2', kind: 'bank', name: 'بنك مصر', lat: 30.05, lng: 31.24, confirmations: '4' }, { id: 'p3', kind: 'casino', name: 'x', lat: 1, lng: 1 }], true);
    expect(places).toHaveLength(2);
    expect(places[0]).toMatchObject({ id: 'shared-p1', sharedId: 'p1', source: 'shared', nameEn: 'Hassan kiosk', pending: true, confirmations: 2 });
    expect(places[1]).toMatchObject({ nameAr: 'بنك مصر', nameEn: undefined, confirmations: 4 });
  });
});

describe('check-ins', () => {
  it('upserts one row per person per step, in the person’s own name', async () => {
    const { people, queries } = setup();
    const result = await people.submitCheckIn({ procedureId: 'poa', stepId: 'sign-in', stance: 'different', note: 'Took two tries', cost: 25 });
    expect(result.ok).toBe(true);
    const [row, options] = called(last(queries.check_ins), 'upsert')[0];
    expect(row).toMatchObject({ account_id: 'u1', procedure_id: 'poa', step_id: 'sign-in', stance: 'different', note: 'Took two tries', cost: 25, institution: 'unspecified', area: 'unspecified' });
    expect(options).toEqual({ onConflict: 'account_id,procedure_id,step_id' });
  });

  it('does nothing when signed out, and reports a database failure', async () => {
    const out = setup({ userId: null });
    expect(await out.people.submitCheckIn({ procedureId: 'p', stepId: 's', stance: 'same', note: '', cost: null })).toEqual({ ok: false, reason: 'signed-out' });
    expect(out.from).not.toHaveBeenCalled();
    const broken = setup({ tables: { check_ins: { error: { code: 'x' } } } });
    expect((await broken.people.submitCheckIn({ procedureId: 'p', stepId: 's', stance: 'same', note: '', cost: null })).ok).toBe(false);
  });

  it('reads the public view for one procedure', async () => {
    const { people, queries } = setup({ tables: { check_ins_public: { data: [rowFor('a', 'same')] } } });
    const result = await people.listPublicCheckIns('poa');
    expect(result.ok && result.value['sign-in'].observations).toHaveLength(1);
    expect(called(last(queries.check_ins_public), 'eq')[0]).toEqual(['procedure_id', 'poa']);
  });
});

describe('stories', () => {
  const draft: ShareDraft = { ...emptyDraft, goal: ' Put the electricity in my name ', institution: 'Electricity branch', area: 'Maadi', month: '2026-11', steps: 'Went with the lease.', outcome: 'done', cost: '120', display: 'first-name', firstName: ' Sara ' };

  it('inserts a trimmed story with the cost as a number and the first name only when chosen, never setting a status', async () => {
    const { people, queries } = setup();
    expect((await people.submitStory(draft, 'poa')).ok).toBe(true);
    const row = called(last(queries.stories), 'insert')[0][0] as Record<string, unknown>;
    expect(row).toMatchObject({ account_id: 'u1', procedure_id: 'poa', goal: 'Put the electricity in my name', cost: 120, display: 'first-name', first_name: 'Sara' });
    expect(row).not.toHaveProperty('status');

    const anon = setup();
    await anon.people.submitStory({ ...draft, display: 'anonymous', cost: '' });
    const anonRow = called(last(anon.queries.stories), 'insert')[0][0] as Record<string, unknown>;
    expect(anonRow).toMatchObject({ first_name: null, cost: null });
  });

  it('needs a signed-in person', async () => {
    expect(await setup({ userId: null }).people.submitStory(draft)).toEqual({ ok: false, reason: 'signed-out' });
  });

  it('lists published stories newest first, for one procedure when asked', async () => {
    const { people, queries } = setup({ tables: { stories_public: { data: [] } } });
    await people.listStories('poa');
    const made = last(queries.stories_public);
    expect(called(made, 'order')[0]).toEqual(['created_at', { ascending: false }]);
    expect(called(made, 'eq')[0]).toEqual(['procedure_id', 'poa']);
    await people.listStories();
    expect(called(last(queries.stories_public), 'eq')).toHaveLength(0);
  });
});

describe('office reports', () => {
  const input = { officeId: 'abbasiya' as const, visitDay: '2026-12-14', wait: '30-60' as const, extraPapers: true, outcome: 'done' as const };

  it('submitOfficeReport sends the row, never note_status, and a trimmed note or null', async () => {
    const { people, queries } = setup();
    expect((await people.submitOfficeReport(input)).ok).toBe(true);
    const row = called(last(queries.office_reports), 'insert')[0][0] as Record<string, unknown>;
    expect(row).toMatchObject({ office_id: 'abbasiya', visit_day: '2026-12-14', wait: '30-60', extra_papers: true, outcome: 'done', note: null });
    expect(row).not.toHaveProperty('note_status');

    const withNote = setup();
    await withNote.people.submitOfficeReport({ ...input, note: ' 2 extra photos ' });
    const noted = called(last(withNote.queries.office_reports), 'insert')[0][0] as Record<string, unknown>;
    expect(noted.note).toBe('2 extra photos');
    expect(noted).not.toHaveProperty('note_status');

    const blank = setup();
    await blank.people.submitOfficeReport({ ...input, note: '   ' });
    expect((called(last(blank.queries.office_reports), 'insert')[0][0] as Record<string, unknown>).note).toBeNull();
  });

  it('submitOfficeReport says duplicate on a unique violation', async () => {
    const { people } = setup({ tables: { office_reports: { error: { code: '23505' } } } });
    expect(await people.submitOfficeReport(input)).toEqual({ ok: false, reason: 'duplicate' });
  });

  it('submitOfficeReport says personal-details on a check violation, and failed on anything else', async () => {
    expect(await setup({ tables: { office_reports: { error: { code: '23514' } } } }).people.submitOfficeReport(input)).toEqual({ ok: false, reason: 'personal-details' });
    expect(await setup({ tables: { office_reports: { error: { code: '42501' } } } }).people.submitOfficeReport(input)).toEqual({ ok: false, reason: 'failed' });
    // A refused visit day has its own code, so it is not mistaken for a note problem.
    expect(await setup({ tables: { office_reports: { error: { code: '22008' } } } }).people.submitOfficeReport(input)).toEqual({ ok: false, reason: 'bad-day' });
  });

  it('submitOfficeReport needs a signed-in person', async () => {
    const out = setup({ userId: null });
    expect(await out.people.submitOfficeReport(input)).toEqual({ ok: false, reason: 'signed-out' });
    expect(out.from).not.toHaveBeenCalled();
  });

  it('listOfficeReports maps rows, drops unknown offices and reads the public view newest first', async () => {
    const row = { id: 'r1', office_id: 'heliopolis', visit_day: '2026-12-13', wait: '1-2h', extra_papers: false, outcome: 'partly', note: 'Bring a photo' };
    const { people, queries } = setup({ tables: { office_reports_public: { data: [row, { ...row, id: 'r2', office_id: 'moon', note: null }, { ...row, id: 'r3', note: null }] } } });
    const result = await people.listOfficeReports();
    expect(result).toEqual({ ok: true, value: [
      { id: 'r1', officeId: 'heliopolis', visitDay: '2026-12-13', wait: '1-2h', extraPapers: false, outcome: 'partly', note: 'Bring a photo' },
      { id: 'r3', officeId: 'heliopolis', visitDay: '2026-12-13', wait: '1-2h', extraPapers: false, outcome: 'partly', note: null },
    ] });
    const made = last(queries.office_reports_public);
    expect(called(made, 'order')[0]).toEqual(['visit_day', { ascending: false }]);
    expect(called(made, 'limit')[0]).toEqual([300]);
  });

  it('listOfficeReports reports a database failure', async () => {
    expect(await setup({ tables: { office_reports_public: { error: { code: 'x' } } } }).people.listOfficeReports()).toEqual({ ok: false, reason: 'failed' });
  });
});

describe('ratings', () => {
  it('upserts a rating of 1 to 5 and refuses anything else without calling the database', async () => {
    const { people, from, queries } = setup();
    expect((await people.ratePlace('osm-node-1', 4)).ok).toBe(true);
    expect(called(last(queries.place_ratings), 'upsert')[0][0]).toEqual({ account_id: 'u1', place_id: 'osm-node-1', stars: 4 });
    from.mockClear();
    for (const bad of [0, 6, 2.5]) expect((await people.ratePlace('osm-node-1', bad)).ok).toBe(false);
    expect(from).not.toHaveBeenCalled();
  });

  it('asks for no ratings when there are no places, and caps the list it asks for', async () => {
    const { people, from, queries } = setup({ tables: { place_ratings_public: { data: [] } } });
    expect(await people.listPlaceRatings([])).toEqual({ ok: true, value: [] });
    expect(from).not.toHaveBeenCalled();
    await people.listPlaceRatings(Array.from({ length: 500 }, (_, i) => `p${i}`));
    expect((called(last(queries.place_ratings_public), 'in')[0][1] as string[]).length).toBe(200);
  });
});

describe('places', () => {
  const bbox = { south: 30, west: 31, north: 30.1, east: 31.1 };

  it('adds a place as the signed-in person, without a status', async () => {
    const { people, queries } = setup();
    expect((await people.addPlace({ kind: 'bank', name: ' Corner ATM ', lat: 30.04, lng: 31.23 })).ok).toBe(true);
    const row = called(last(queries.user_places), 'insert')[0][0] as Record<string, unknown>;
    expect(row).toEqual({ account_id: 'u1', kind: 'bank', name: 'Corner ATM', lat: 30.04, lng: 31.23 });
  });

  it('lists confirmed places for everyone, and unconfirmed ones only when signed in', async () => {
    const tables = { places_public: { data: [{ id: 'a', kind: 'copy', name: 'Copy', lat: 30.05, lng: 31.05, confirmations: 3 }] }, places_pending: { data: [{ id: 'b', kind: 'fawry', name: 'New', lat: 30.06, lng: 31.06, confirmations: 1 }] } };
    const signedIn = await setup({ tables }).people.listPlaces(bbox);
    expect(signedIn.ok && signedIn.value.map(p => [p.sharedId, p.pending])).toEqual([['a', false], ['b', true]]);
    const visitor = setup({ userId: null, tables });
    const seen = await visitor.people.listPlaces(bbox);
    expect(seen.ok && seen.value.map(p => p.sharedId)).toEqual(['a']);
    expect(visitor.from).not.toHaveBeenCalledWith('places_pending');
  });

  it('limits the search to the box', async () => {
    const { people, queries } = setup({ tables: { places_public: { data: [] }, places_pending: { data: [] } } });
    await people.listPlaces(bbox);
    const made = last(queries.places_public);
    expect(called(made, 'gte')).toEqual([['lat', 30], ['lng', 31]]);
    expect(called(made, 'lte')).toEqual([['lat', 30.1], ['lng', 31.1]]);
  });

  it('confirms through the database function', async () => {
    const { people, rpc } = setup();
    expect((await people.confirmPlace('p1')).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('confirm_place', { target: 'p1' });
    expect(await setup({ userId: null }).people.confirmPlace('p1')).toEqual({ ok: false, reason: 'signed-out' });
    expect((await setup({ rpcError: true }).people.confirmPlace('p1')).ok).toBe(false);
  });
});

describe('reports', () => {
  it('inserts a report as the person, trims the detail, and treats a repeat report as fine', async () => {
    const { people, queries } = setup();
    expect((await people.report({ targetType: 'story', targetId: 's1', reason: 'abuse', detail: 'x'.repeat(900) })).ok).toBe(true);
    const row = called(last(queries.reports), 'insert')[0][0] as Record<string, unknown>;
    expect(row).toMatchObject({ reporter_id: 'u1', target_type: 'story', target_id: 's1', reason: 'abuse' });
    expect((row.detail as string).length).toBe(500);
    expect((await setup({ tables: { reports: { error: { code: '23505' } } } }).people.report({ targetType: 'story', targetId: 's1', reason: 'spam' })).ok).toBe(true);
    expect((await setup({ tables: { reports: { error: { code: 'XX000' } } } }).people.report({ targetType: 'story', targetId: 's1', reason: 'spam' })).ok).toBe(false);
    expect(await setup({ userId: null }).people.report({ targetType: 'story', targetId: 's1', reason: 'spam' })).toEqual({ ok: false, reason: 'signed-out' });
  });
});

describe('blocking', () => {
  it('blocks whoever wrote a story or added a place, through the database function', async () => {
    const { people, rpc } = setup();
    expect((await people.blockAuthor('story', 's1')).ok).toBe(true);
    expect(rpc).toHaveBeenLastCalledWith('block_author', { target_type: 'story', target_id: 's1' });
    await people.blockAuthor('place', 'p1');
    expect(rpc).toHaveBeenLastCalledWith('block_author', { target_type: 'place', target_id: 'p1' });
  });

  it('lists the person’s own blocks and drops rows with no id', async () => {
    const { people } = setup({ tables: { my_blocks: { data: [{ id: 'b1', label: 'A story', created_at: '2026-12-03T10:00:00Z' }, { id: '', label: 'x' }] } } });
    expect(await people.listBlocked()).toEqual({ ok: true, value: [{ id: 'b1', label: 'A story', createdAt: '2026-12-03T10:00:00Z' }] });
  });

  it('undoes one block', async () => {
    const { people, rpc } = setup();
    expect((await people.unblock('b1')).ok).toBe(true);
    expect(rpc).toHaveBeenLastCalledWith('unblock_author', { block: 'b1' });
  });

  it('asks for sign-in first, and says when the server refuses', async () => {
    const visitor = setup({ userId: null });
    expect(await visitor.people.blockAuthor('story', 's1')).toEqual({ ok: false, reason: 'signed-out' });
    expect(await visitor.people.listBlocked()).toEqual({ ok: false, reason: 'signed-out' });
    expect(await visitor.people.unblock('b1')).toEqual({ ok: false, reason: 'signed-out' });
    expect(visitor.rpc).not.toHaveBeenCalled();
    const broken = setup({ rpcError: true, tables: { my_blocks: { error: { code: 'x' } } } });
    expect(await broken.people.blockAuthor('story', 's1')).toEqual({ ok: false, reason: 'failed' });
    expect(await broken.people.unblock('b1')).toEqual({ ok: false, reason: 'failed' });
    expect(await broken.people.listBlocked()).toEqual({ ok: false, reason: 'failed' });
  });
});
