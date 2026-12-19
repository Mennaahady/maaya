/** Office visits beyond the first form: taking one back, repeated paper requests, and how an office is right now. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { OFFICES, PAPER_KINDS, type OfficeId, type OfficeReport, type PaperPattern, type WaitBand } from '@/features/office-reports/offices';
import type { CurrentRow } from '@/features/office-reports/queue';
import { WAIT_ORDER } from '@/features/office-reports/summary';
import { PILOT_SERVICES } from '@/features/offices/office-facts';
import { mapOfficeReports, type Result } from './people';

type Row = Record<string, unknown>;

export type QueueResult = { ok: true; value: void } | { ok: false; reason: 'failed' | 'signed-out' | 'duplicate' | 'too-many' };
/** One of the person's own "I'm here now" entries. */
export type MyQueueEntry = { id: string; officeId: OfficeId; wait: WaitBand; at: string };

export type OfficeCommunity = {
  /** This person's own recent visits, so one can be taken back. */
  listMyOfficeReports(): Promise<Result<OfficeReport[]>>;
  withdrawOfficeReport(id: string): Promise<Result>;
  listOfficePapers(): Promise<Result<PaperPattern[]>>;
  listCurrentQueue(officeId?: OfficeId): Promise<Result<CurrentRow[]>>;
  submitQueueNow(officeId: OfficeId, wait: WaitBand): Promise<QueueResult>;
  listMyQueueNow(): Promise<Result<MyQueueEntry[]>>;
  withdrawQueueNow(id: string): Promise<Result>;
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const office = (value: unknown) => OFFICES.find(item => item.id === value)?.id;
const band = (value: unknown) => WAIT_ORDER.find(item => item === value);

export function mapPaperPatterns(rows: Row[]): PaperPattern[] {
  return rows.flatMap(row => {
    const officeId = office(row.office_id);
    const serviceId = PILOT_SERVICES.find(item => item === row.service_id);
    const kind = PAPER_KINDS.find(item => item === row.kind);
    const people = Number(row.people);
    return officeId && serviceId && kind && people >= 2 ? [{ officeId, serviceId, kind, people, firstDay: text(row.first_day), lastDay: text(row.last_day) }] : [];
  });
}

export function mapCurrentRows(rows: Row[]): CurrentRow[] {
  return rows.flatMap(row => {
    const officeId = office(row.office_id);
    const wait = band(row.wait);
    return officeId && wait && text(row.valid_until) ? [{ officeId, wait, people: Number(row.people), officePeople: Number(row.office_people), latestAt: text(row.latest_at), validUntil: text(row.valid_until) }] : [];
  });
}

export function createOfficeCommunity(client: SupabaseClient, getUserId: () => Promise<string | null>): OfficeCommunity {
  const failed = { ok: false as const, reason: 'failed' as const };
  const signedOut = { ok: false as const, reason: 'signed-out' as const };
  async function read<T>(run: () => PromiseLike<{ data: unknown; error: unknown }>, map: (rows: Row[]) => T): Promise<Result<T>> {
    try {
      const { data, error } = await run();
      return error ? failed : { ok: true, value: map((data ?? []) as Row[]) };
    } catch { return failed; }
  }
  async function mine<T>(run: (userId: string) => PromiseLike<{ data: unknown; error: unknown }>, map: (rows: Row[]) => T): Promise<Result<T>> {
    const userId = await getUserId().catch(() => null);
    return userId ? read(() => run(userId), map) : signedOut;
  }
  const remove = async (table: string, id: string): Promise<Result> => {
    const result = await mine(userId => client.from(table).delete().eq('id', id).eq('account_id', userId), () => undefined);
    return result;
  };

  return {
    listMyOfficeReports: () => mine(userId => client.from('office_reports').select('*').eq('account_id', userId).order('visit_day', { ascending: false }).limit(20), mapOfficeReports),
    withdrawOfficeReport: id => remove('office_reports', id),
    listOfficePapers: () => read(() => client.from('office_papers_public').select('*').order('last_day', { ascending: false }).limit(200), mapPaperPatterns),
    listCurrentQueue: officeId => read(() => client.rpc('office_queue_current', { p_office: officeId ?? null }), mapCurrentRows),
    async submitQueueNow(officeId, wait) {
      try {
        const userId = await getUserId();
        if (!userId) return signedOut;
        const { error } = await client.from('office_queue_now').insert({ account_id: userId, office_id: officeId, wait });
        if (!error) return { ok: true, value: undefined };
        return error.code === '23505' ? { ok: false, reason: 'duplicate' } : error.code === 'P0001' ? { ok: false, reason: 'too-many' } : failed;
      } catch { return failed; }
    },
    listMyQueueNow: () => mine(userId => client.from('office_queue_now').select('*').eq('account_id', userId).order('created_at', { ascending: false }).limit(10), rows => rows.flatMap(row => {
      const officeId = office(row.office_id);
      const wait = band(row.wait);
      return officeId && wait ? [{ id: text(row.id), officeId, wait, at: text(row.created_at) }] : [];
    })),
    withdrawQueueNow: id => remove('office_queue_now', id),
  };
}
