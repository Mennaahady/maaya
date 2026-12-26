import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { JOURNEY_KEY, loadJourney, parseJourney, saveJourney, type Journey, type KeyValueStore } from './storage';

const procedure = catalog[0];
const steps = procedure.steps.length;
const journey = (extra: Partial<Journey> = {}): Journey => ({ procedureId: procedure.id, checked: Array(steps).fill(false), checkIns: {}, ...extra });
const raw = (value: unknown) => JSON.stringify(value);

function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; }, removeItem: key => { delete data[key]; } };
}

describe('parseJourney', () => {
  it('reads back a valid journey with its check-ins', () => {
    const stored = journey({ checked: [true, false, false, false], checkIns: { 'sign-in': { stepId: 'sign-in', stance: 'different', note: 'Took two tries', at: '2026-11-30T10:00:00.000Z', cost: 25 } } });
    expect(parseJourney(raw(stored))).toEqual(stored);
  });

  it('returns null for nothing, bad JSON, wrong shapes and unknown procedures', () => {
    expect(parseJourney(null)).toBeNull();
    expect(parseJourney('')).toBeNull();
    expect(parseJourney('{not json')).toBeNull();
    expect(parseJourney(raw([1, 2]))).toBeNull();
    expect(parseJourney(raw({ procedureId: 42 }))).toBeNull();
    expect(parseJourney(raw(journey({ procedureId: 'does-not-exist' })))).toBeNull();
  });

  it('returns null when the steps no longer match the catalog', () => {
    expect(parseJourney(raw(journey({ checked: [true] })))).toBeNull();
    expect(parseJourney(raw(journey({ checked: Array(steps).fill('yes') as unknown as boolean[] })))).toBeNull();
  });

  it('drops a damaged check-in and keeps the rest', () => {
    const good = { stepId: 'sign-in', stance: 'same', note: '', at: '2026-11-30T10:00:00.000Z' };
    const result = parseJourney(raw({ ...journey(), checkIns: {
      'sign-in': good,
      'details-and-fee': { stepId: 'details-and-fee', stance: 'maybe', note: '', at: '2026-11-30T10:00:00.000Z' },
      'verify-and-sign': { stepId: 'verify-and-sign', stance: 'same', note: 'x'.repeat(500), at: '2026-11-30T10:00:00.000Z' },
      delivery: { stepId: 'delivery', stance: 'same', note: '', at: 'yesterday' },
      'not-a-step': good,
    } }));
    expect(Object.keys(result?.checkIns ?? {})).toEqual(['sign-in']);
  });

  it('rejects negative, infinite or non-numeric costs', () => {
    for (const cost of [-5, 'ten', null]) {
      const result = parseJourney(raw({ ...journey(), checkIns: { 'sign-in': { stepId: 'sign-in', stance: 'same', note: '', at: '2026-11-30T10:00:00.000Z', cost } } }));
      expect(result?.checkIns['sign-in']).toBeUndefined();
    }
  });
});

describe('load and save', () => {
  it('saves and loads through the store', () => {
    const store = fakeStore();
    saveJourney(store, journey({ checked: [true, true, false, false] }));
    expect(store.data[JOURNEY_KEY]).toBeDefined();
    expect(loadJourney(store)?.checked).toEqual([true, true, false, false]);
  });

  it('removes the entry when the journey is cleared', () => {
    const store = fakeStore();
    saveJourney(store, journey());
    saveJourney(store, null);
    expect(store.data[JOURNEY_KEY]).toBeUndefined();
  });

  it('never throws when storage is missing, blocked or full', () => {
    const blocked: KeyValueStore = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(loadJourney(undefined)).toBeNull();
    expect(loadJourney(blocked)).toBeNull();
    expect(() => saveJourney(blocked, journey())).not.toThrow();
    expect(() => saveJourney(undefined, journey())).not.toThrow();
  });
});
