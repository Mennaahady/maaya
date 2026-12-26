/**
 * Several saved checklists on one device, each tied to step ids, not to positions. The older single checklist
 * (`maaya.journey.v1`) is still written for the active one, so an older version of the app keeps working.
 */
import { NOTE_MAX, type CheckIn } from '@/features/checkins/checkin';
import type { Procedure } from '@/knowledge/procedures/types';
import { RULE_VERSION, stepOf, type PlanStep } from '@/knowledge/rules/rules';
import { JOURNEY_KEY, type Journey, type KeyValueStore } from './storage';

export const COLLECTION_KEY = 'maaya.journeys.v2';

export type SavedStep = PlanStep & { /** A short fingerprint of the wording when it was saved or last reviewed. */ mark: string };
export type SavedJourney = {
  id: string;
  procedureId: string;
  ruleVersion: number;
  steps: SavedStep[];
  done: string[];
  checkIns: Record<string, CheckIn>;
  savedAt: string;
  /** Whose it is: null for a guest, otherwise the account. */
  owner: string | null;
  /** Finished and put away: kept, but no longer offered as what to do next. */
  archived?: true;
  /** Set when an old checklist could not be matched step for step. Nothing is ticked until the person looks. */
  review?: 'migrated';
  /** The old stored text of such a checklist, kept so nothing is lost. */
  legacy?: string;
};
export type Collection = { version: 2; activeId: string | null; journeys: SavedJourney[]; /** The old-format text last written, to notice changes an older app made. */ mirror: string | null };

type Find = (id: string) => Procedure | null | undefined;

export const EMPTY: Collection = { version: 2, activeId: null, journeys: [], mirror: null };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** djb2: enough to notice that a sentence changed. */
function fingerprint(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

/** Empty when the wording is not here to compare, as on a website preview. */
function markOf(ref: string, procedureId: string, find: Find): string {
  const found = stepOf(ref, procedureId, find);
  return found && !found.procedure.locked && !found.step.locked ? fingerprint(found.step.text.en) : '';
}

export const activeJourney = (collection: Collection): SavedJourney | null => collection.journeys.find(journey => journey.id === collection.activeId) ?? null;

export const nextStep = (journey: SavedJourney): SavedStep | null => journey.steps.find(step => !journey.done.includes(step.ref)) ?? null;

export const updateActive = (collection: Collection, change: (journey: SavedJourney) => SavedJourney): Collection =>
  ({ ...collection, journeys: collection.journeys.map(journey => (journey.id === collection.activeId ? change(journey) : journey)) });

export const updateJourney = (collection: Collection, id: string, change: (journey: SavedJourney) => SavedJourney): Collection =>
  ({ ...collection, journeys: collection.journeys.map(journey => (journey.id === id ? change(journey) : journey)) });

/**
 * What one person may see on a shared device: what was saved without an account, and their own. Another account's
 * checklists stay stored but out of sight.
 */
export function forOwner(collection: Collection, owner: string | null): Collection {
  const journeys = collection.journeys.filter(journey => journey.owner === null || journey.owner === owner);
  const activeId = journeys.some(journey => journey.id === collection.activeId) ? collection.activeId : journeys[journeys.length - 1]?.id ?? null;
  return { ...collection, journeys, activeId };
}

export const forget = (collection: Collection, id: string): Collection => {
  const journeys = collection.journeys.filter(journey => journey.id !== id);
  return { ...collection, journeys, activeId: collection.activeId === id ? journeys[journeys.length - 1]?.id ?? null : collection.activeId };
};

export type PlanDiff = { added: string[]; removed: string[]; changed: string[] };

/** What would be different if this plan replaced the saved one. */
export function diffPlan(journey: SavedJourney, plan: PlanStep[], find: Find): PlanDiff {
  const saved = new Map(journey.steps.map(step => [step.ref, step]));
  const next = new Set(plan.map(step => step.ref));
  const locked = find(journey.procedureId)?.locked === true;
  return {
    added: locked ? [] : plan.filter(step => !saved.has(step.ref)).map(step => step.ref),
    removed: locked ? [] : journey.steps.filter(step => !next.has(step.ref)).map(step => step.ref),
    changed: plan.filter(step => { const before = saved.get(step.ref)?.mark; const now = markOf(step.ref, journey.procedureId, find); return Boolean(before && now && before !== now); }).map(step => step.ref),
  };
}

/** The person has looked at the new wording. */
export const markSeen = (collection: Collection, find: Find): Collection =>
  updateActive(collection, journey => ({ ...journey, review: undefined, steps: journey.steps.map(step => ({ ...step, mark: markOf(step.ref, journey.procedureId, find) || step.mark })) }));

/**
 * Save or replace the checklist for a service and make it the active one. Steps that stay keep their tick,
 * unless their wording changed; a new step is never ticked.
 */
export function startJourney(collection: Collection, procedureId: string, plan: PlanStep[], find: Find, now: Date, owner: string | null): Collection {
  const old = collection.journeys.find(journey => journey.procedureId === procedureId && journey.owner === owner);
  const changed = old ? new Set(diffPlan(old, plan, find).changed) : new Set<string>();
  const steps = plan.map(step => ({ ...step, mark: markOf(step.ref, procedureId, find) }));
  const has = new Set(plan.map(step => step.ref));
  const journey: SavedJourney = {
    id: old?.id ?? `${procedureId}-${now.getTime().toString(36)}-${collection.journeys.length}`,
    procedureId,
    ruleVersion: RULE_VERSION,
    steps,
    done: old ? old.done.filter(ref => has.has(ref) && !changed.has(ref)) : [],
    checkIns: old?.checkIns ?? {},
    savedAt: old?.savedAt ?? now.toISOString(),
    owner,
  };
  return { ...collection, activeId: journey.id, journeys: old ? collection.journeys.map(item => (item.id === old.id ? journey : item)) : [...collection.journeys, journey] };
}

/** The active checklist in the shape the older parts of the app use: one tick for each of the service's own steps. */
export const legacyView = (journey: SavedJourney, procedure: Procedure): Journey =>
  ({ procedureId: journey.procedureId, checked: procedure.steps.map(step => journey.done.includes(step.id)), checkIns: journey.checkIns });

/** Put a change made to the older shape back. Ticks on borrowed steps are left as they are. */
export function applyLegacy(collection: Collection, legacy: Journey, procedure: Procedure): Collection {
  return updateActive(collection, journey => {
    if (journey.procedureId !== legacy.procedureId) return journey;
    const own = new Set(procedure.steps.map(step => step.id));
    const done = [...journey.done.filter(ref => !own.has(ref)), ...procedure.steps.filter((_, index) => legacy.checked[index]).map(step => step.id)];
    return { ...journey, done, checkIns: legacy.checkIns };
  });
}

function parseCheckIns(value: unknown): Record<string, CheckIn> {
  const out: Record<string, CheckIn> = {};
  if (!isRecord(value)) return out;
  for (const [stepId, item] of Object.entries(value)) {
    if (!isRecord(item)) continue;
    const { stance, note, at, cost, by } = item;
    if ((stance !== 'same' && stance !== 'different') || typeof note !== 'string' || note.length > NOTE_MAX || typeof at !== 'string') continue;
    out[stepId] = {
      stepId, stance, note, at,
      ...(typeof cost === 'number' && Number.isFinite(cost) && cost >= 0 ? { cost } : {}),
      ...(typeof by === 'string' && by !== '' ? { by } : {}),
    };
  }
  return out;
}

function parse(raw: string | null): Collection | null {
  if (!raw) return null;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!isRecord(data) || data.version !== 2 || !Array.isArray(data.journeys)) return null;
  const journeys = data.journeys.flatMap((item): SavedJourney[] => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.procedureId !== 'string' || !Array.isArray(item.steps) || !Array.isArray(item.done)) return [];
    const steps = item.steps.flatMap((step): SavedStep[] => (isRecord(step) && typeof step.ref === 'string'
      ? [{ ref: step.ref, status: step.status === 'check' ? 'check' : 'required', ...(typeof step.ruleId === 'string' ? { ruleId: step.ruleId } : {}), mark: typeof step.mark === 'string' ? step.mark : '' }]
      : []));
    return [{
      id: item.id, procedureId: item.procedureId, ruleVersion: Number(item.ruleVersion) || 0, steps,
      done: item.done.filter((ref): ref is string => typeof ref === 'string'), checkIns: parseCheckIns(item.checkIns),
      savedAt: typeof item.savedAt === 'string' ? item.savedAt : '', owner: typeof item.owner === 'string' ? item.owner : null,
      ...(item.archived === true ? { archived: true as const } : {}), ...(item.review === 'migrated' ? { review: 'migrated' as const } : {}), ...(typeof item.legacy === 'string' ? { legacy: item.legacy } : {}),
    }];
  });
  const activeId = journeys.some(journey => journey.id === data.activeId) ? (data.activeId as string) : journeys[journeys.length - 1]?.id ?? null;
  return { version: 2, activeId, journeys, mirror: typeof data.mirror === 'string' ? data.mirror : null };
}

/** Take the old single checklist into the collection, matching ticks by the old step order. */
function takeIn(collection: Collection, raw: string, find: Find, now: Date): Collection {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return collection; }
  if (!isRecord(data) || typeof data.procedureId !== 'string' || !Array.isArray(data.checked)) return collection;
  const procedure = find(data.procedureId);
  if (!procedure) return collection;
  const same = collection.journeys.filter(journey => journey.procedureId === procedure.id);
  const existing = same.find(journey => journey.id === collection.activeId) ?? same.find(journey => journey.owner === null);
  const plan = existing?.steps ?? procedure.steps.map(step => ({ ref: step.id, status: 'required' as const }));
  const started = existing ? { ...collection, activeId: existing.id } : startJourney(collection, procedure.id, plan, find, now, null);
  const checked = data.checked;
  const fits = checked.length === procedure.steps.length && checked.every(value => typeof value === 'boolean');
  if (!fits) return existing ? started : updateActive(started, journey => ({ ...journey, review: 'migrated', legacy: raw }));
  return applyLegacy(started, { procedureId: procedure.id, checked: checked as boolean[], checkIns: parseCheckIns(data.checkIns) }, procedure);
}

const read = (store: KeyValueStore | undefined, key: string): string | null => { try { return store?.getItem(key) ?? null; } catch { return null; } };

export function loadCollection(store: KeyValueStore | undefined, find: Find, now: Date): Collection {
  const collection = parse(read(store, COLLECTION_KEY)) ?? EMPTY;
  const old = read(store, JOURNEY_KEY);
  return old && old !== collection.mirror ? takeIn(collection, old, find, now) : collection;
}

/**
 * Write the collection, read it back, and only then update the older copy. Returns false if the new copy could
 * not be written; the older one is then left as it was.
 */
export function saveCollection(store: KeyValueStore | undefined, collection: Collection, find: Find, owner: string | null = null): boolean {
  if (!store) return false;
  // Only what this person may see goes into the older copy.
  const active = activeJourney(forOwner(collection, owner));
  const procedure = active ? find(active.procedureId) : null;
  // A checklist waiting for review keeps the old text. A website preview keeps every step id, so it maps as usual.
  const mirror = !active ? null : active.review ? active.legacy ?? null : procedure ? JSON.stringify(legacyView(active, procedure)) : read(store, JOURNEY_KEY);
  try {
    const text = JSON.stringify({ ...collection, mirror });
    store.setItem(COLLECTION_KEY, text);
    if (store.getItem(COLLECTION_KEY) !== text) return false;
    if (mirror === null) store.removeItem(JOURNEY_KEY);
    else store.setItem(JOURNEY_KEY, mirror);
    return true;
  } catch { return false; }
}

/** Remove every saved checklist, in both formats. */
export function clearCollection(store: KeyValueStore | undefined): void {
  try { store?.removeItem(COLLECTION_KEY); store?.removeItem(JOURNEY_KEY); } catch { /* nothing to do */ }
}
