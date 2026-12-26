import { describe, expect, it } from 'vitest';
import { alertTimes, cairoInstant, clearExpiry, EMPTY_EXPIRY, EXPIRY_KEY, FIRST_ALERT_ID, loadExpiry, MAX_ALERTS, parseLeads, plannedAlerts, removeItem, saveExpiry, upsertItem, type Draft } from './expiry';

const NOW = new Date('2026-12-17T10:00:00Z');
const draft = (date: string, leads = [30, 7, 1], over: Partial<Draft> = {}): Draft => ({ category: 'passport', date, time: '09:00', leads, ...over });
const days = (date: string, leads = [30, 7, 1], now = NOW) => alertTimes(draft(date, leads), now).map(alert => alert.day);

describe('when the alerts fall', () => {
  it('counts calendar days back from the date, across a leap day and a year end', () => {
    expect(days('2028-03-01', [1])).toEqual(['2028-02-29']);
    expect(days('2027-01-05', [7, 1])).toEqual(['2026-12-29', '2027-01-04']);
  });

  it('keeps 9 in the morning in Cairo, in winter and in summer', () => {
    expect(cairoInstant('2027-01-15', '09:00').toISOString()).toBe('2027-01-15T07:00:00.000Z');
    expect(cairoInstant('2027-07-15', '09:00').toISOString()).toBe('2027-07-15T06:00:00.000Z');
  });

  it('skips what is already past and has nothing for a date that is gone or too close', () => {
    expect(days('2026-12-20')).toEqual(['2026-12-19']);
    expect(days('2026-12-17')).toEqual([]);
    expect(days('2020-01-01')).toEqual([]);
  });

  it('reads the days-before box, dropping repeats and nonsense', () => {
    expect(parseLeads('30, 7,1, 7')).toEqual([30, 7, 1]);
    expect(parseLeads('٣٠، ٧')).toEqual([30, 7]);
    expect(parseLeads('soon, -3, 0, 4000')).toEqual([]);
  });
});

describe('the saved dates and their alert numbers', () => {
  it('gives each date and lead its own number, the same after a restart, never 1001', () => {
    let state = upsertItem(EMPTY_EXPIRY, draft('2027-06-01'));
    state = upsertItem(state, draft('2027-09-01', [30], { category: 'residence' }));
    const first = plannedAlerts(state, NOW);
    expect(new Set(first.map(alert => alert.id)).size).toBe(4);
    expect(first.every(alert => alert.id >= FIRST_ALERT_ID)).toBe(true);
    const memory = new Map<string, string>();
    const store = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); }, removeItem: (key: string) => { memory.delete(key); } };
    expect(saveExpiry(store, state)).toBe(true);
    expect(plannedAlerts(loadExpiry(store), NOW)).toEqual(first);
    clearExpiry(store);
    expect(memory.has(EXPIRY_KEY)).toBe(false);
  });

  it('drops the old alerts when a date is edited or deleted', () => {
    let state = upsertItem(EMPTY_EXPIRY, draft('2027-06-01'));
    const before = plannedAlerts(state, NOW).map(alert => alert.id);
    state = upsertItem(state, draft('2027-08-01'), state.items[0].id);
    const after = plannedAlerts(state, NOW).map(alert => alert.id);
    expect(state.items).toHaveLength(1);
    expect(after.some(id => before.includes(id))).toBe(false);
    expect(plannedAlerts(removeItem(state, state.items[0].id), NOW)).toEqual([]);
  });

  it('keeps the soonest when there are more than a phone will hold', () => {
    let state = EMPTY_EXPIRY;
    for (let month = 1; month <= 9; month += 1) state = upsertItem(state, draft(`2027-0${month}-28`, [30, 25, 20, 15, 10, 7, 3, 1]));
    const planned = plannedAlerts(state, NOW);
    expect(planned).toHaveLength(MAX_ALERTS);
    expect(planned.map(alert => alert.at.getTime())).toEqual([...planned.map(alert => alert.at.getTime())].sort((a, b) => a - b));
  });

  it('ignores damaged storage', () => {
    expect(loadExpiry({ getItem: () => '{x', setItem: () => {}, removeItem: () => {} })).toEqual(EMPTY_EXPIRY);
    expect(loadExpiry(undefined)).toEqual(EMPTY_EXPIRY);
  });
});
