import { findProcedure } from '@/knowledge/procedures/app-catalog';
import { NOTE_MAX, type CheckIn } from '@/features/checkins/checkin';

/** The one journey a person is following, kept on their own device. */
export type Journey = { procedureId: string; checked: boolean[]; checkIns: Record<string, CheckIn> };

export const JOURNEY_KEY = 'maaya.journey.v1';

/** The part of `Storage` we use, so tests can pass a fake. */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

export function parseCheckIn(stepId: string, value: unknown): CheckIn | null {
  if (!isRecord(value)) return null;
  const { stance, note, at, cost, by } = value;
  if (stance !== 'same' && stance !== 'different') return null;
  if (typeof note !== 'string' || note.length > NOTE_MAX) return null;
  if (typeof at !== 'string' || Number.isNaN(Date.parse(at))) return null;
  if (cost !== undefined && (typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0)) return null;
  return { stepId, stance, note, at, ...(cost === undefined ? {} : { cost }), ...(typeof by === 'string' && by !== '' ? { by } : {}) };
}

/**
 * Read a stored journey back. Stored text can be old, edited or damaged, so anything that does not match
 * a procedure and its steps in the current catalog is dropped. A bad check-in is dropped alone.
 */
export function parseJourney(raw: string | null): Journey | null {
  if (!raw) return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!isRecord(data) || typeof data.procedureId !== 'string') return null;
  const procedure = findProcedure(data.procedureId);
  if (!procedure) return null;
  const checked = data.checked;
  if (!Array.isArray(checked) || checked.length !== procedure.steps.length || !checked.every(value => typeof value === 'boolean')) return null;
  const checkIns: Record<string, CheckIn> = {};
  if (isRecord(data.checkIns)) {
    for (const step of procedure.steps) {
      const parsed = parseCheckIn(step.id, data.checkIns[step.id]);
      if (parsed) checkIns[step.id] = parsed;
    }
  }
  return { procedureId: procedure.id, checked: checked as boolean[], checkIns };
}

// Storage can be missing or blocked (private windows, site settings) and can be full. None of that may break the page.
export function loadJourney(store: KeyValueStore | undefined): Journey | null {
  try { return parseJourney(store?.getItem(JOURNEY_KEY) ?? null); } catch { return null; }
}

export function saveJourney(store: KeyValueStore | undefined, journey: Journey | null): void {
  try {
    if (!store) return;
    if (journey) store.setItem(JOURNEY_KEY, JSON.stringify(journey));
    else store.removeItem(JOURNEY_KEY);
  } catch { /* nothing to do: the journey still works for this visit */ }
}

/** The browser's storage, or undefined where it is blocked. */
export function deviceStore(): KeyValueStore | undefined {
  try { return typeof window === 'undefined' ? undefined : window.localStorage; } catch { return undefined; }
}
