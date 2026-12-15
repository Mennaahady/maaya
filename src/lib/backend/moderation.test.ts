import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { createSupabaseModeration, mapBanned, mapHeldStories, mapPendingPlaces, mapReports } from './moderation';

function query(result: { data?: unknown; error?: unknown }) {
  const calls: [string, unknown[]][] = [];
  const q: Record<string, unknown> = { then: (resolve: (value: unknown) => unknown) => resolve({ data: result.data ?? null, error: result.error ?? null }) };
  for (const name of ['select', 'eq', 'is', 'order', 'limit', 'update', 'delete', 'maybeSingle']) q[name] = (...args: unknown[]) => { calls.push([name, args]); return q; };
  return { q, calls };
}

function setup(over: { userId?: string | null; tables?: Record<string, { data?: unknown; error?: unknown }>; rpc?: { data?: unknown; error?: unknown } } = {}) {
  const made: Record<string, ReturnType<typeof query>[]> = {};
  const from = vi.fn((table: string) => { const item = query(over.tables?.[table] ?? { data: [] }); (made[table] ??= []).push(item); return item.q; });
  const rpc = vi.fn().mockResolvedValue({ data: over.rpc?.data ?? null, error: over.rpc?.error ?? null });
  const moderation = createSupabaseModeration({ from, rpc } as unknown as SupabaseClient, async () => (over.userId === undefined ? 'mod1' : over.userId));
  return { moderation, made, rpc };
}
const calls = (item: ReturnType<typeof query> | undefined, name: string) => (item?.calls ?? []).filter(([n]) => n === name).map(([, args]) => args);
const lastOf = (list: ReturnType<typeof query>[]) => list[list.length - 1];

describe('mappers', () => {
  it('maps held stories with their status and display choice', () => {
    const base = { id: 's1', goal: 'G', institution: 'I', area: 'A', month: '2026-11', steps: 'S', outcome: 'done', created_at: '2026-11-30T10:00:00Z' };
    const stories = mapHeldStories([{ ...base, status: 'held', display: 'first-name', first_name: 'Sara' }, { ...base, id: 's2', status: 'rejected' }]);
    expect(stories.map(s => [s.id, s.status, s.displayChoice, s.firstName])).toEqual([['s1', 'held', 'first-name', 'Sara'], ['s2', 'rejected', 'anonymous', null]]);
  });

  it('drops reports and places with unknown values', () => {
    expect(mapReports([{ id: 'r1', target_type: 'story', target_id: 's', reason: 'abuse', detail: 'd', created_at: 'x' }, { id: 'r2', target_type: 'user', target_id: 's', reason: 'abuse' }, { id: 'r3', target_type: 'story', target_id: 's', reason: 'rude' }]).map(r => r.id)).toEqual(['r1']);
    expect(mapPendingPlaces([{ id: 'p1', kind: 'bank', name: null, lat: 30, lng: 31, created_at: 'x' }, { id: 'p2', kind: 'casino', lat: 1, lng: 1 }, { id: 'p3', kind: 'bank', lat: 'north', lng: 1 }]).map(p => p.id)).toEqual(['p1']);
  });
});

describe('moderation calls', () => {
  it('asks the database whether the signed-in account is a moderator, and not at all when signed out', async () => {
    expect(await setup({ rpc: { data: true } }).moderation.isModerator()).toEqual({ ok: true, value: true });
    expect(await setup({ rpc: { data: false } }).moderation.isModerator()).toEqual({ ok: true, value: false });
    const out = setup({ userId: null });
    expect(await out.moderation.isModerator()).toEqual({ ok: false, reason: 'signed-out' });
    expect(out.rpc).not.toHaveBeenCalled();
  });

  it('lists held stories oldest first and open reports that are unresolved', async () => {
    const { moderation, made } = setup();
    await moderation.listHeldStories();
    expect(calls(lastOf(made.stories), 'eq')[0]).toEqual(['status', 'held']);
    expect(calls(lastOf(made.stories), 'order')[0]).toEqual(['created_at', { ascending: true }]);
    await moderation.listOpenReports();
    expect(calls(lastOf(made.reports), 'is')[0]).toEqual(['resolved_at', null]);
  });

  it('records who reviewed a story, when, and a trimmed note', async () => {
    const { moderation, made } = setup();
    expect((await moderation.reviewStory('s1', 'published', ` ${'n'.repeat(600)} `)).ok).toBe(true);
    const patch = calls(lastOf(made.stories), 'update')[0][0] as Record<string, unknown>;
    expect(patch).toMatchObject({ status: 'published', reviewed_by: 'mod1' });
    expect((patch.moderator_note as string).length).toBe(500);
    expect(typeof patch.reviewed_at).toBe('string');
    expect(calls(lastOf(made.stories), 'eq')[0]).toEqual(['id', 's1']);
    expect(await setup({ userId: null }).moderation.reviewStory('s1', 'rejected')).toEqual({ ok: false, reason: 'signed-out' });
  });

  it('approves or rejects places, resolves reports, and reports a database failure', async () => {
    const { moderation, made } = setup();
    await moderation.reviewPlace('p1', 'visible');
    expect(calls(lastOf(made.user_places), 'update')[0][0]).toEqual({ status: 'visible' });
    await moderation.resolveReport('r1');
    expect(Object.keys(calls(lastOf(made.reports), 'update')[0][0] as object)).toEqual(['resolved_at']);
    expect((await setup({ tables: { reports: { error: { code: 'x' } } } }).moderation.resolveReport('r1')).ok).toBe(false);
  });

  it('lists held office notes newest first, dropping unknown offices and empty notes', async () => {
    const row = { id: 'n1', office_id: 'qubba', visit_day: '2026-12-12', note: 'Bring a photo', note_status: 'held' };
    const { moderation, made } = setup({ tables: { office_reports: { data: [row, { ...row, id: 'n2', office_id: 'moon' }, { ...row, id: 'n3', note: null }] } } });
    expect(await moderation.listHeldOfficeNotes()).toEqual({ ok: true, value: [{ id: 'n1', officeId: 'qubba', visitDay: '2026-12-12', note: 'Bring a photo' }] });
    expect(calls(lastOf(made.office_reports), 'eq')[0]).toEqual(['note_status', 'held']);
    expect(calls(lastOf(made.office_reports), 'order')[0]).toEqual(['created_at', { ascending: false }]);
  });

  it('getOfficeNote reads one note with its status, and gives null when gone or empty', async () => {
    const row = { id: 'n1', office_id: 'qubba', visit_day: '2026-12-12', note: 'Bring a photo', note_status: 'published' };
    const { moderation, made } = setup({ tables: { office_reports: { data: row } } });
    expect(await moderation.getOfficeNote('n1')).toEqual({ ok: true, value: { id: 'n1', officeId: 'qubba', visitDay: '2026-12-12', note: 'Bring a photo', status: 'published' } });
    expect(calls(lastOf(made.office_reports), 'eq')[0]).toEqual(['id', 'n1']);
    expect(await setup({ tables: { office_reports: { data: null } } }).moderation.getOfficeNote('n1')).toEqual({ ok: true, value: null });
    expect((await setup({ tables: { office_reports: { error: { code: 'x' } } } }).moderation.getOfficeNote('n1')).ok).toBe(false);
  });

  it('reviewOfficeNote updates note_status for that id', async () => {
    const { moderation, made } = setup();
    expect((await moderation.reviewOfficeNote('n1', 'published')).ok).toBe(true);
    expect(calls(lastOf(made.office_reports), 'update')[0][0]).toEqual({ note_status: 'published' });
    expect(calls(lastOf(made.office_reports), 'eq')[0]).toEqual(['id', 'n1']);
    expect((await setup({ tables: { office_reports: { error: { code: 'x' } } } }).moderation.reviewOfficeNote('n1', 'rejected')).ok).toBe(false);
  });

  it('gets one story by id, or null when it is gone', async () => {
    const found = setup({ tables: { stories: { data: { id: 's1', goal: 'G', institution: 'I', area: 'A', month: '2026-11', steps: 'S', outcome: 'done', status: 'published' } } } });
    const result = await found.moderation.getStory('s1');
    expect(result.ok && result.value?.status).toBe('published');
    const gone = await setup({ tables: { stories: { data: null } } }).moderation.getStory('s1');
    expect(gone).toEqual({ ok: true, value: null });
  });
});

describe('banning', () => {
  it('maps the banned list and drops rows with no account', () => {
    expect(mapBanned([{ account_id: 'a1', reason: 'spam', banned_at: '2026-12-02T10:00:00Z' }, { reason: 'x' }])).toEqual([{ accountId: 'a1', reason: 'spam', bannedAt: '2026-12-02T10:00:00Z' }]);
  });

  it('asks the database to ban the author of a story or a place, with the reason trimmed, and does nothing when signed out', async () => {
    const { moderation, rpc } = setup();
    expect((await moderation.banAuthor('story', 's1', 'r'.repeat(400), true)).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('ban_author', { target_type: 'story', target_id: 's1', why: 'r'.repeat(300), remove_content: true });
    await moderation.banAuthor('place', 'p1', 'abuse', false);
    expect(rpc).toHaveBeenLastCalledWith('ban_author', { target_type: 'place', target_id: 'p1', why: 'abuse', remove_content: false });
    const out = setup({ userId: null });
    expect(await out.moderation.banAuthor('story', 's1', '', false)).toEqual({ ok: false, reason: 'signed-out' });
    expect(out.rpc).not.toHaveBeenCalled();
  });

  it('reports a refused ban, such as banning a moderator', async () => {
    expect((await setup({ rpc: { error: { code: '42501' } } }).moderation.banAuthor('story', 's1', '', false)).ok).toBe(false);
  });

  it('lists banned accounts newest first, and unbans by account', async () => {
    const { moderation, made } = setup({ tables: { banned_accounts: { data: [{ account_id: 'a1', reason: 'spam', banned_at: 'x' }] } } });
    const list = await moderation.listBanned();
    expect(list.ok && list.value.map(entry => entry.accountId)).toEqual(['a1']);
    expect(calls(lastOf(made.banned_accounts), 'order')[0]).toEqual(['banned_at', { ascending: false }]);
    expect((await moderation.unban('a1')).ok).toBe(true);
    expect(calls(lastOf(made.banned_accounts), 'delete')).toHaveLength(1);
    expect(calls(lastOf(made.banned_accounts), 'eq')[0]).toEqual(['account_id', 'a1']);
  });
});
