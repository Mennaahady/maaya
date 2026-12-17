import type { SupabaseClient } from '@supabase/supabase-js';
import type { Observation, Stance } from '@/features/consensus/consensus';
import type { OfficeId, OfficeReport, PaperKind, ReportService, VisitOutcome, WaitBand } from '@/features/office-reports/offices';
import { PILOT_SERVICES } from '@/features/offices/office-facts';
import { createOfficeCommunity, type OfficeCommunity } from './office-community';
import { OFFICES } from '@/features/office-reports/offices';
import { parseAmount, type CostReport } from '@/features/costs/costs';
import type { Bbox, Place, PlaceKind } from '@/features/places/types';
import { PLACE_KINDS } from '@/features/places/types';
import type { PlaceRatingReport } from '@/features/reviews/ratings';
import type { ShareDraft } from '@/features/share/draft';

export type Result<T = void> = { ok: true; value: T } | { ok: false; reason: 'failed' | 'signed-out' };

export type CheckInInput = {
  procedureId: string;
  stepId: string;
  stance: Stance;
  note: string;
  /** EGP, or null for none. */
  cost: number | null;
  institution?: string;
  area?: string;
};

/** What people said about one step, in the shapes the agreement and cost logic read. */
export type StepPeople = { observations: Observation[]; costs: CostReport[] };

export type PublicStory = {
  id: string;
  procedureId: string | null;
  goal: string;
  institution: string;
  area: string;
  month: string;
  steps: string;
  requirements: string;
  unexpected: string;
  outcome: ShareDraft['outcome'];
  advice: string;
  cost: number | null;
  firstName: string | null;
  createdAt: string;
};

/** `listing` is a place from the built-in directory or OpenStreetMap, which no one here wrote. */
export type ReportTarget = 'story' | 'place' | 'ai-answer' | 'listing' | 'office-note';
export type ReportReason = 'inaccurate' | 'private-info' | 'abuse' | 'spam' | 'other';
export const REPORT_REASONS: ReportReason[] = ['inaccurate', 'private-info', 'abuse', 'spam', 'other'];

export type ReportInput = { targetType: ReportTarget; targetId: string; reason: ReportReason; detail?: string };

export type OfficeReportInput = { officeId: OfficeId; visitDay: string; wait: WaitBand; extraPapers: boolean; outcome: VisitOutcome; note?: string; serviceId?: ReportService | null; paperKinds?: PaperKind[] };
/** `duplicate`: this person already reported that office that day. `personal-details`: the note was refused by the database check. `bad-day`: the visit day is not today or in the last 6 days. */
export type OfficeReportResult = { ok: true; value: void } | { ok: false; reason: 'failed' | 'signed-out' | 'duplicate' | 'personal-details' | 'bad-day' };

/** Something a person blocked from. `label` is what was on the screen then. No account id ever reaches the app. */
export type Blocked = { id: string; label: string; createdAt: string };

/** Everything people write and read. Each call acts as the signed-in person, and the database rules decide what is allowed. */
export type People = OfficeCommunity & {
  submitCheckIn(input: CheckInInput): Promise<Result>;
  /** Check-ins for steps that at least 5 different people have checked, grouped by step. */
  listPublicCheckIns(procedureId: string): Promise<Result<Record<string, StepPeople>>>;
  /** Lands held for a moderator. Never published by this call. */
  submitStory(draft: ShareDraft, procedureId?: string | null): Promise<Result>;
  listStories(procedureId?: string | null): Promise<Result<PublicStory[]>>;
  /** The note, if any, lands held for a moderator: the database sets its status. */
  submitOfficeReport(input: OfficeReportInput): Promise<OfficeReportResult>;
  /** Reports of offices that at least 2 different people reported in the last 14 days, newest visit first. */
  listOfficeReports(): Promise<Result<OfficeReport[]>>;
  ratePlace(placeId: string, stars: number): Promise<Result>;
  listPlaceRatings(placeIds: string[]): Promise<Result<PlaceRatingReport[]>>;
  addPlace(input: { kind: PlaceKind; name: string; lat: number; lng: number }): Promise<Result>;
  /** Places people added: confirmed or approved ones for everyone, plus unconfirmed ones when signed in. */
  listPlaces(bbox: Bbox): Promise<Result<Place[]>>;
  confirmPlace(sharedId: string): Promise<Result>;
  report(input: ReportInput): Promise<Result>;
  /** Hide what the author of a story or an added place wrote, from this person only. */
  blockAuthor(targetType: 'story' | 'place', targetId: string): Promise<Result>;
  listBlocked(): Promise<Result<Blocked[]>>;
  unblock(blockId: string): Promise<Result>;
};

type Row = Record<string, unknown>;
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const num = (value: unknown): number | null => (value === null || value === undefined ? null : Number.isFinite(Number(value)) ? Number(value) : null);
const failed = (): Result<never> => ({ ok: false, reason: 'failed' });
const okVoid = (): Result => ({ ok: true, value: undefined });

/** Public check-in rows to what the agreement and cost logic read. The row id stands in for the account: one row per account is a database rule. */
export function mapCheckIns(rows: Row[]): Record<string, StepPeople> {
  const byStep: Record<string, StepPeople> = {};
  for (const row of rows) {
    const stance = row.stance === 'same' || row.stance === 'different' ? row.stance : null;
    const stepId = text(row.step_id);
    if (!stance || !stepId) continue;
    const bucket = (byStep[stepId] ??= { observations: [], costs: [] });
    const base = { accountId: text(row.id), at: text(row.at), institution: text(row.institution), area: text(row.area) };
    bucket.observations.push({ ...base, stance });
    const amount = num(row.cost);
    if (amount !== null) bucket.costs.push({ ...base, amountEgp: amount });
  }
  return byStep;
}

const OUTCOMES = ['done', 'partly', 'open', 'gave-up'] as const;

export function mapStories(rows: Row[]): PublicStory[] {
  return rows.flatMap(row => {
    const outcome = OUTCOMES.find(value => value === row.outcome);
    if (!outcome || !text(row.id)) return [];
    return [{
      id: text(row.id), procedureId: typeof row.procedure_id === 'string' ? row.procedure_id : null,
      goal: text(row.goal), institution: text(row.institution), area: text(row.area), month: text(row.month), steps: text(row.steps),
      requirements: text(row.requirements), unexpected: text(row.unexpected), outcome, advice: text(row.advice), cost: num(row.cost),
      firstName: typeof row.first_name === 'string' && row.first_name ? row.first_name : null, createdAt: text(row.created_at),
    }];
  });
}

const WAITS: WaitBand[] = ['under-30', '30-60', '1-2h', 'over-2h'];
const VISIT_OUTCOMES: VisitOutcome[] = ['done', 'partly', 'sent-away'];

/** Public office report rows to `OfficeReport`. Rows with an unknown office, band or outcome are dropped. */
export function mapOfficeReports(rows: Row[]): OfficeReport[] {
  return rows.flatMap(row => {
    const office = OFFICES.find(item => item.id === row.office_id);
    const wait = WAITS.find(value => value === row.wait);
    const outcome = VISIT_OUTCOMES.find(value => value === row.outcome);
    if (!office || !wait || !outcome || !text(row.id) || !text(row.visit_day)) return [];
    const serviceId = PILOT_SERVICES.find(value => value === row.service_id);
    return [{ id: text(row.id), officeId: office.id, visitDay: text(row.visit_day), wait, extraPapers: row.extra_papers === true, outcome, note: text(row.note) || null, ...(serviceId ? { serviceId } : {}) }];
  });
}

export function mapRatings(rows: Row[]): PlaceRatingReport[] {
  return rows.flatMap(row => {
    const stars = num(row.stars);
    return stars !== null && text(row.id) && text(row.place_id) ? [{ accountId: text(row.id), placeId: text(row.place_id), stars, at: text(row.at) }] : [];
  });
}

/** Places people added. The id is prefixed so it never collides with an OpenStreetMap id. */
export function mapPlaces(rows: Row[], pending: boolean): Place[] {
  return rows.flatMap(row => {
    const kind = PLACE_KINDS.find(value => value === row.kind);
    const lat = num(row.lat);
    const lng = num(row.lng);
    if (!kind || lat === null || lng === null || !text(row.id)) return [];
    const name = typeof row.name === 'string' && row.name ? row.name : undefined;
    const arabic = name && /[؀-ۿ]/.test(name);
    return [{
      id: `shared-${text(row.id)}`, sharedId: text(row.id), kind, lat, lng, source: 'shared' as const,
      nameEn: name && !arabic ? name : undefined, nameAr: name && arabic ? name : undefined,
      confirmations: num(row.confirmations) ?? 0, pending,
    }];
  });
}

export function createSupabasePeople(client: SupabaseClient, getUserId: () => Promise<string | null>): People {
  const call = async (name: string, args: Record<string, unknown>): Promise<Result> => {
    try {
      if (!(await getUserId())) return { ok: false, reason: 'signed-out' };
      const { error } = await client.rpc(name, args);
      return error ? failed() : okVoid();
    } catch { return failed(); }
  };

  return {
    ...createOfficeCommunity(client, getUserId),
    async submitCheckIn(input) {
      try {
        const userId = await getUserId();
        if (!userId) return { ok: false, reason: 'signed-out' };
        const { error } = await client.from('check_ins').upsert(
          { account_id: userId, procedure_id: input.procedureId, step_id: input.stepId, stance: input.stance, note: input.note, cost: input.cost, institution: input.institution || 'unspecified', area: input.area || 'unspecified' },
          { onConflict: 'account_id,procedure_id,step_id' },
        );
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async listPublicCheckIns(procedureId) {
      try {
        const { data, error } = await client.from('check_ins_public').select('*').eq('procedure_id', procedureId);
        return error ? failed() : { ok: true, value: mapCheckIns((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async submitStory(draft, procedureId = null) {
      try {
        const userId = await getUserId();
        if (!userId) return { ok: false, reason: 'signed-out' };
        const cost = draft.cost.trim() ? parseAmount(draft.cost) : null;
        const { error } = await client.from('stories').insert({
          account_id: userId, procedure_id: procedureId, goal: draft.goal.trim(), institution: draft.institution.trim(), area: draft.area.trim(), month: draft.month,
          steps: draft.steps.trim(), requirements: draft.requirements.trim(), unexpected: draft.unexpected.trim(), outcome: draft.outcome, advice: draft.advice.trim(),
          cost, display: draft.display, first_name: draft.display === 'first-name' && draft.firstName.trim() ? draft.firstName.trim() : null,
        });
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async listStories(procedureId = null) {
      try {
        let query = client.from('stories_public').select('*').order('created_at', { ascending: false }).limit(20);
        if (procedureId) query = query.eq('procedure_id', procedureId);
        const { data, error } = await query;
        return error ? failed() : { ok: true, value: mapStories((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async submitOfficeReport(input) {
      try {
        const userId = await getUserId();
        if (!userId) return { ok: false, reason: 'signed-out' };
        // note_status is never sent: a database trigger holds every note for a moderator.
        // The two newer columns are sent only when filled in, so this works before their migration is run.
        const { error } = await client.from('office_reports').insert({
          account_id: userId, office_id: input.officeId, visit_day: input.visitDay, wait: input.wait, extra_papers: input.extraPapers, outcome: input.outcome, note: input.note?.trim() || null,
          ...(input.serviceId ? { service_id: input.serviceId } : {}),
          ...(input.extraPapers && input.paperKinds?.length ? { paper_kinds: input.paperKinds } : {}),
        });
        if (!error) return okVoid();
        if (error.code === '23505') return { ok: false, reason: 'duplicate' };
        // The visit-day trigger raises 22008; a check violation (23514) is the note.
        if (error.code === '22008') return { ok: false, reason: 'bad-day' };
        if (error.code === '23514') return { ok: false, reason: 'personal-details' };
        return failed();
      } catch { return failed(); }
    },

    async listOfficeReports() {
      try {
        const { data, error } = await client.from('office_reports_public').select('*').order('visit_day', { ascending: false }).limit(300);
        return error ? failed() : { ok: true, value: mapOfficeReports((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async ratePlace(placeId, stars) {
      try {
        const userId = await getUserId();
        if (!userId) return { ok: false, reason: 'signed-out' };
        if (!Number.isInteger(stars) || stars < 1 || stars > 5) return failed();
        const { error } = await client.from('place_ratings').upsert({ account_id: userId, place_id: placeId, stars }, { onConflict: 'account_id,place_id' });
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async listPlaceRatings(placeIds) {
      try {
        if (placeIds.length === 0) return { ok: true, value: [] };
        const { data, error } = await client.from('place_ratings_public').select('*').in('place_id', placeIds.slice(0, 200));
        return error ? failed() : { ok: true, value: mapRatings((data ?? []) as Row[]) };
      } catch { return failed(); }
    },

    async addPlace(input) {
      try {
        const userId = await getUserId();
        if (!userId) return { ok: false, reason: 'signed-out' };
        const { error } = await client.from('user_places').insert({ account_id: userId, kind: input.kind, name: input.name.trim() || null, lat: input.lat, lng: input.lng });
        return error ? failed() : okVoid();
      } catch { return failed(); }
    },

    async listPlaces(bbox) {
      try {
        const area = <T extends { gte: (c: string, v: number) => T; lte: (c: string, v: number) => T }>(query: T) =>
          query.gte('lat', bbox.south).lte('lat', bbox.north).gte('lng', bbox.west).lte('lng', bbox.east);
        const shown = await area(client.from('places_public').select('*')).limit(200);
        if (shown.error) return failed();
        const places = mapPlaces((shown.data ?? []) as Row[], false);
        if (await getUserId()) {
          const waiting = await area(client.from('places_pending').select('*')).limit(200);
          if (!waiting.error) places.push(...mapPlaces((waiting.data ?? []) as Row[], true));
        }
        return { ok: true, value: places };
      } catch { return failed(); }
    },

    confirmPlace: sharedId => call('confirm_place', { target: sharedId }),

    blockAuthor: (targetType, targetId) => call('block_author', { target_type: targetType, target_id: targetId }),

    unblock: blockId => call('unblock_author', { block: blockId }),

    async listBlocked() {
      try {
        if (!(await getUserId())) return { ok: false, reason: 'signed-out' };
        const { data, error } = await client.from('my_blocks').select('*').order('created_at', { ascending: false });
        if (error) return failed();
        return { ok: true, value: ((data ?? []) as Row[]).flatMap(row => (text(row.id) ? [{ id: text(row.id), label: text(row.label), createdAt: text(row.created_at) }] : [])) };
      } catch { return failed(); }
    },

    async report(input) {
      try {
        const userId = await getUserId();
        if (!userId) return { ok: false, reason: 'signed-out' };
        const { error } = await client.from('reports').insert({ reporter_id: userId, target_type: input.targetType, target_id: input.targetId, reason: input.reason, detail: (input.detail ?? '').slice(0, 500) });
        // A second report of the same thing by the same person is not an error to them.
        return error && error.code !== '23505' ? failed() : okVoid();
      } catch { return failed(); }
    },
  };
}
