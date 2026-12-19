/**
 * "Now" at an office. The database already applies the threshold; this repeats it on the phone, so a total
 * stops being shown when it is no longer true even if the next fetch fails. It never predicts a wait.
 */
import type { OfficeId, WaitBand } from './offices';
import { WAIT_ORDER } from './summary';

/** A pilot default, the same as in the migration. */
export const CURRENT_MINUTES = 60;
export const MIN_PEOPLE = 2;
/** How often an open office screen asks again. */
export const REFRESH_MS = 60_000;

export type CurrentRow = { officeId: OfficeId; wait: WaitBand; people: number; officePeople: number; latestAt: string; validUntil: string };
export type CurrentQueue = { bands: { wait: WaitBand; people: number }[]; people: number; latestAt: string; disagree: boolean };

export function currentQueue(rows: CurrentRow[], office: OfficeId, now: Date): CurrentQueue | null {
  const mine = rows.filter(row => row.officeId === office && Date.parse(row.validUntil) > now.getTime());
  if (!mine.length || mine[0].officePeople < MIN_PEOPLE) return null;
  const bands = WAIT_ORDER.flatMap(wait => mine.filter(row => row.wait === wait).map(row => ({ wait, people: row.people })));
  return { bands, people: mine[0].officePeople, latestAt: mine[0].latestAt, disagree: bands.length > 1 };
}

export const minutesAgo = (at: string, now: Date) => Math.max(0, Math.floor((now.getTime() - Date.parse(at)) / 60_000));
