/**
 * "Remind me before expiry". The person types the date; nothing is read from a document and no number or photo
 * is kept. Lead times are a convenience, not a legal deadline. Everything stays on the device.
 */
import type { KeyValueStore } from '@/features/journey/storage';

export const CATEGORIES = ['passport', 'residence', 'visa', 'national-id', 'licence', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Draft = { category: Category; date: string; time: string; leads: number[]; /** The saved checklist a tap should open. */ journeyId?: string; /** The account that saved it; absent for a guest. */ owner?: string };
export type ExpiryItem = Draft & { id: string; /** The phone's notification number for each lead. */ alertIds: Record<string, number> };
export type ExpiryState = { version: 1; nextAlertId: number; items: ExpiryItem[] };

export const EXPIRY_KEY = 'maaya.expiry.v1';
export const DEFAULT_LEADS = [30, 7, 1];
export const DEFAULT_TIME = '09:00';
/** Numbers below this belong to other reminders (1001 is the two-day checklist one). */
export const FIRST_ALERT_ID = 2000;
/** An iPhone keeps 64 waiting notifications. */
export const MAX_ALERTS = 60;
export const EMPTY_EXPIRY: ExpiryState = { version: 1, nextAlertId: FIRST_ALERT_ID, items: [] };

export type Alert = { lead: number; day: string; at: Date };
export type PlannedAlert = Alert & { id: number; itemId: string; journeyId?: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** What the Cairo clock reads at this moment, as if it were UTC. */
function cairoWall(instant: number): number {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(instant)).map(part => [part.type, part.value]));
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
}

/** The moment the Cairo clock shows this day and time, with summer time taken into account. */
export function cairoInstant(day: string, time: string): Date {
  const wanted = Date.parse(`${day}T${time}:00Z`);
  const first = wanted - (cairoWall(wanted) - wanted);
  return new Date(wanted - (cairoWall(first) - first));
}

const daysBefore = (day: string, count: number) => new Date(Date.parse(`${day}T12:00:00Z`) - count * 86_400_000).toISOString().slice(0, 10);

/** The alerts still to come for one date, soonest first. */
export function alertTimes(draft: Draft, now: Date): Alert[] {
  if (!DAY.test(draft.date) || !TIME.test(draft.time) || Number.isNaN(Date.parse(`${draft.date}T12:00:00Z`))) return [];
  return draft.leads
    .map(lead => { const day = daysBefore(draft.date, lead); return { lead, day, at: cairoInstant(day, draft.time) }; })
    .filter(alert => alert.at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** "30, 7, 1" in either kind of digits. At most 8 whole numbers of days, 1 to 730. */
export function parseLeads(text: string): number[] {
  const latin = text.replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660));
  const numbers = latin.split(/[,،\s]+/).filter(part => /^\d+$/.test(part)).map(Number).filter(value => value >= 1 && value <= 730);
  return [...new Set(numbers)].slice(0, 8);
}

/** Add a date, or replace one. A replaced date gets new alert numbers, so nothing old can be mistaken for new. */
export function upsertItem(state: ExpiryState, draft: Draft, id?: string): ExpiryState {
  let next = state.nextAlertId;
  const alertIds = Object.fromEntries(draft.leads.map(lead => [String(lead), next++]));
  const item: ExpiryItem = { ...draft, id: id ?? `date-${state.nextAlertId}`, alertIds };
  const known = state.items.some(old => old.id === item.id);
  return { version: 1, nextAlertId: next, items: known ? state.items.map(old => (old.id === item.id ? item : old)) : [...state.items, item] };
}

export const removeItem = (state: ExpiryState, id: string): ExpiryState => ({ ...state, items: state.items.filter(item => item.id !== id) });

/** The dates this person may see: saved without an account, or their own. */
export const forOwner = (state: ExpiryState, owner: string | null): ExpiryState => ({ ...state, items: state.items.filter(item => !item.owner || item.owner === owner) });

/** Everything the phone should be holding, soonest first, within what it can hold. */
export function plannedAlerts(state: ExpiryState, now: Date): PlannedAlert[] {
  return state.items
    .flatMap(item => alertTimes(item, now).map(alert => ({ ...alert, id: item.alertIds[String(alert.lead)], itemId: item.id, ...(item.journeyId ? { journeyId: item.journeyId } : {}) })))
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_ALERTS);
}

export function loadExpiry(store: KeyValueStore | undefined): ExpiryState {
  try {
    const data = JSON.parse(store?.getItem(EXPIRY_KEY) ?? 'null') as Partial<ExpiryState> | null;
    if (!data || data.version !== 1 || !Array.isArray(data.items)) return EMPTY_EXPIRY;
    const items = data.items.filter(item => item && typeof item.id === 'string' && CATEGORIES.includes(item.category) && DAY.test(item.date) && TIME.test(item.time) && Array.isArray(item.leads) && typeof item.alertIds === 'object');
    return { version: 1, nextAlertId: Math.max(FIRST_ALERT_ID, Number(data.nextAlertId) || FIRST_ALERT_ID), items };
  } catch { return EMPTY_EXPIRY; }
}

export function saveExpiry(store: KeyValueStore | undefined, state: ExpiryState): boolean {
  try {
    if (!store) return false;
    store.setItem(EXPIRY_KEY, JSON.stringify(state));
    return true;
  } catch { return false; }
}

export function clearExpiry(store: KeyValueStore | undefined): void {
  try { store?.removeItem(EXPIRY_KEY); } catch { /* nothing to do */ }
}
