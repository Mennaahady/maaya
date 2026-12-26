import type { SupabaseClient } from '@supabase/supabase-js';
import type { PlaceKind } from '@/features/places/types';
import { PLACE_KINDS } from '@/features/places/types';
import type { OfficeId } from '@/features/office-reports/offices';
import { OFFICES } from '@/features/office-reports/offices';
import type { PublicStory, ReportReason, ReportTarget, Result } from './people';
import { mapStories } from './people';

export type HeldStory = PublicStory & { status: 'held' | 'published' | 'rejected'; displayChoice: 'anonymous' | 'first-name' };
/** A note on an office report, waiting for a moderator. */
export type HeldOfficeNote = { id: string; officeId: OfficeId; visitDay: string; note: string };
/** An office note a report points at, with where it stands (null: no longer has a status). */
export type ReportedOfficeNote = HeldOfficeNote & { status: 'held' | 'published' | 'rejected' | null };
export type PendingPlace = { id: string; kind: PlaceKind; name: string | null; lat: number; lng: number; createdAt: string };
export type OpenReport = { id: string; targetType: ReportTarget; targetId: string; reason: ReportReason; detail: string; createdAt: string };

export type Account = { id: string; name: string | null; email: string | null; joinedAt: string };
/** The newest people first, and how many there are in all. */
export type Accounts = { total: number; accounts: Account[] };

export type PlusOrder = { id: string; name: string | null; email: string | null; pass: string; amountMinor: number; status: string; paidAt: string | null; endsAt: string | null };
/** activeNow: accounts with Plus running today. revenueMinor: all paid orders, before any fee, in US dollars. */
export type PlusOrders = { total: number; activeNow: number; revenueMinor: number; orders: PlusOrder[] };

/** Someone with Plus running today. `paid`: they have a paid order. `code`: the promo code they used, if any. */
export type PlusPerson = { accountId: string; name: string | null; email: string | null; endsAt: string; paid: boolean; code: string | null };

export type BannedAccount = { accountId: string; reason: string; bannedAt: string };

/** The moderator's tools. The database lets only accounts in the moderators table use them. */
export type Moderation = {
  isModerator(): Promise<Result<boolean>>;
  listHeldStories(): Promise<Result<HeldStory[]>>;
  getStory(id: string): Promise<Result<HeldStory | null>>;
  reviewStory(id: string, decision: 'published' | 'rejected', note?: string): Promise<Result>;
  listHeldOfficeNotes(): Promise<Result<HeldOfficeNote[]>>;
  /** One office note by report id, for a report about it. null when it is gone or has no note. */
  getOfficeNote(id: string): Promise<Result<ReportedOfficeNote | null>>;
  reviewOfficeNote(id: string, decision: 'published' | 'rejected'): Promise<Result>;
  listPendingPlaces(): Promise<Result<PendingPlace[]>>;
  reviewPlace(id: string, decision: 'visible' | 'rejected'): Promise<Result>;
  listOpenReports(): Promise<Result<OpenReport[]>>;
  resolveReport(id: string): Promise<Result>;
  /** Ban whoever wrote a story or added a place. With removeContent, everything they wrote is rejected too. */
  banAuthor(targetType: 'story' | 'place', targetId: string, reason: string, removeContent: boolean): Promise<Result>;
  listBanned(): Promise<Result<BannedAccount[]>>;
  listAccounts(): Promise<Result<Accounts>>;
  listPlusOrders(): Promise<Result<PlusOrders>>;
  listPlusPeople(): Promise<Result<PlusPerson[]>>;
  unban(accountId: string): Promise<Result>;
};

type Row = Record<string, unknown>;
const failed = (): Result<never> => ({ ok: false, reason: 'failed' });
const okVoid = (): Result => ({ ok: true, value: undefined });
const text = (v: unknown) => (typeof v === 'string' ? v : '');

export function mapHeldStories(rows: Row[]): HeldStory[] {
  const mapped = mapStories(rows);
  return mapped.flatMap(story => {
    const row = rows.find(item => item.id === story.id);
    const status = row?.status === 'published' || row?.status === 'rejected' ? row.status : 'held';
    return [{ ...story, status, displayChoice: row?.display === 'first-name' ? ('first-name' as const) : ('anonymous' as const) }];
  });
}

const REASONS: ReportReason[] = ['inaccurate', 'private-info', 'abuse', 'spam', 'other'];
const TARGETS: ReportTarget[] = ['story', 'place', 'ai-answer', 'listing', 'office-note'];

export function mapReports(rows: Row[]): OpenReport[] {
  return rows.flatMap(row => {
    const reason = REASONS.find(value => value === row.reason);
    const targetType = TARGETS.find(value => value === row.target_type);
    return reason && targetType && text(row.id) ? [{ id: text(row.id), targetType, targetId: text(row.target_id), reason, detail: text(row.detail), createdAt: text(row.created_at) }] : [];
  });
}

export function mapHeldOfficeNotes(rows: Row[]): HeldOfficeNote[] {
  return rows.flatMap(row => {
    const office = OFFICES.find(item => item.id === row.office_id);
    return office && text(row.id) && text(row.note) ? [{ id: text(row.id), officeId: office.id, visitDay: text(row.visit_day), note: text(row.note) }] : [];
  });
}

export function mapPendingPlaces(rows: Row[]): PendingPlace[] {
  return rows.flatMap(row => {
    const kind = PLACE_KINDS.find(value => value === row.kind);
    const lat = Number(row.lat);
    const lng = Number(row.lng);
    return kind && text(row.id) && Number.isFinite(lat) && Number.isFinite(lng) ? [{ id: text(row.id), kind, name: typeof row.name === 'string' ? row.name : null, lat, lng, createdAt: text(row.created_at) }] : [];
  });
}

export function mapBanned(rows: Row[]): BannedAccount[] {
  return rows.flatMap(row => (text(row.account_id) ? [{ accountId: text(row.account_id), reason: text(row.reason), bannedAt: text(row.banned_at) }] : []));
}

export function mapAccounts(rows: Row[]): Accounts {
  const accounts = rows.flatMap(row => (text(row.account_id) ? [{ id: text(row.account_id), name: text(row.name) || null, email: text(row.email) || null, joinedAt: text(row.joined_at) }] : []));
  return { total: Number(rows[0]?.total) || accounts.length, accounts };
}

export function mapPlusOrders(rows: Row[]): PlusOrders {
  const orders = rows.flatMap(row => (text(row.order_id) ? [{ id: text(row.order_id), name: text(row.name) || null, email: text(row.email) || null, pass: text(row.pass), amountMinor: Number(row.amount_minor) || 0, status: text(row.status), paidAt: text(row.paid_at) || null, endsAt: text(row.ends_at) || null }] : []));
  return { total: Number(rows[0]?.total) || orders.length, activeNow: Number(rows[0]?.active_now) || 0, revenueMinor: Number(rows[0]?.revenue_minor) || 0, orders };
}

export function mapPlusPeople(rows: Row[]): PlusPerson[] {
  return rows.flatMap(row => (text(row.account_id) ? [{ accountId: text(row.account_id), name: text(row.name) || null, email: text(row.email) || null, endsAt: text(row.ends_at), paid: row.paid === true, code: text(row.code) || null }] : []));
}

export function createSupabaseModeration(client: SupabaseClient, getUserId: () => Promise<string | null>): Moderation {
  return {
    async listAccounts() {
      try {
        const { data, error } = await client.rpc('list_accounts');
        return error ? failed() : { ok: true, value: mapAccounts((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async listPlusOrders() {
      try {
        const { data, error } = await client.rpc('list_plus_orders');
        return error ? failed() : { ok: true, value: mapPlusOrders((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async listPlusPeople() {
      try {
        const { data, error } = await client.rpc('list_plus_people');
        return error ? failed() : { ok: true, value: mapPlusPeople((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async isModerator() {
      try {
        if (!(await getUserId())) return { ok: false, reason: 'signed-out' };
        const { data, error } = await client.rpc('is_moderator');
        return error ? failed() : { ok: true, value: data === true };
      } catch { return failed(); }
    },

    async listHeldStories() {
      try {
        const { data, error } = await client.from('stories').select('*').eq('status', 'held').order('created_at', { ascending: true }).limit(50);
        return error ? failed() : { ok: true, value: mapHeldStories((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async getStory(id) {
      try {
        const { data, error } = await client.from('stories').select('*').eq('id', id).maybeSingle();
        if (error) return failed();
        return { ok: true, value: data ? (mapHeldStories([data as Row])[0] ?? null) : null };
      } catch { return failed(); }
    },

    async reviewStory(id, decision, note = '') {
      try {
        const userId = await getUserId();
        if (!userId) return { ok: false, reason: 'signed-out' };
        const { error } = await client.from('stories').update({ status: decision, moderator_note: note.trim().slice(0, 500) || null, reviewed_by: userId, reviewed_at: new Date().toISOString() }).eq('id', id);
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async listHeldOfficeNotes() {
      try {
        const { data, error } = await client.from('office_reports').select('*').eq('note_status', 'held').order('created_at', { ascending: false }).limit(50);
        return error ? failed() : { ok: true, value: mapHeldOfficeNotes((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async getOfficeNote(id) {
      try {
        const { data, error } = await client.from('office_reports').select('*').eq('id', id).maybeSingle();
        if (error) return failed();
        const note = data ? mapHeldOfficeNotes([data as Row])[0] : undefined;
        const status = (data as Row | null)?.note_status;
        return { ok: true, value: note ? { ...note, status: status === 'held' || status === 'published' || status === 'rejected' ? status : null } : null };
      } catch { return failed(); }
    },

    async reviewOfficeNote(id, decision) {
      try {
        const { error } = await client.from('office_reports').update({ note_status: decision }).eq('id', id);
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async listPendingPlaces() {
      try {
        const { data, error } = await client.from('user_places').select('*').eq('status', 'pending').order('created_at', { ascending: true }).limit(50);
        return error ? failed() : { ok: true, value: mapPendingPlaces((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async reviewPlace(id, decision) {
      try {
        const { error } = await client.from('user_places').update({ status: decision }).eq('id', id);
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async listOpenReports() {
      try {
        const { data, error } = await client.from('reports').select('*').is('resolved_at', null).order('created_at', { ascending: true }).limit(100);
        return error ? failed() : { ok: true, value: mapReports((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async banAuthor(targetType, targetId, reason, removeContent) {
      try {
        if (!(await getUserId())) return { ok: false, reason: 'signed-out' };
        const { error } = await client.rpc('ban_author', { target_type: targetType, target_id: targetId, why: reason.slice(0, 300), remove_content: removeContent });
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async listBanned() {
      try {
        const { data, error } = await client.from('banned_accounts').select('*').order('banned_at', { ascending: false }).limit(100);
        return error ? failed() : { ok: true, value: mapBanned((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async unban(accountId) {
      try {
        const { error } = await client.from('banned_accounts').delete().eq('account_id', accountId);
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async resolveReport(id) {
      try {
        const { error } = await client.from('reports').update({ resolved_at: new Date().toISOString() }).eq('id', id);
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },
  };
}
