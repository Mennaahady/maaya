import { describe, expect, it } from 'vitest';
import { AI_CONSENT_VERSION } from '@/features/legal/config';
import type { KeyValueStore } from '@/features/journey/storage';
import { AI_CONSENT_KEY, giveAiConsent, loadAiConsent, parseAiConsent, withdrawAiConsent } from './ai-consent';

function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; }, removeItem: key => { delete data[key]; } };
}
const NOW = new Date('2026-12-01T10:00:00Z');

describe('AI agreement', () => {
  it('is not given until the person gives it', () => {
    expect(loadAiConsent(fakeStore())).toBeNull();
    expect(loadAiConsent(undefined)).toBeNull();
  });

  it('is saved with the text version and the time, and read back', () => {
    const store = fakeStore();
    giveAiConsent(store, NOW);
    expect(JSON.parse(store.data[AI_CONSENT_KEY])).toEqual({ version: AI_CONSENT_VERSION, at: NOW.toISOString() });
    expect(loadAiConsent(store)).toEqual({ version: AI_CONSENT_VERSION, at: NOW.toISOString() });
  });

  it('can be taken back', () => {
    const store = fakeStore();
    giveAiConsent(store, NOW);
    withdrawAiConsent(store);
    expect(loadAiConsent(store)).toBeNull();
  });

  it('does not count an agreement to an older text, or a damaged value', () => {
    expect(parseAiConsent(JSON.stringify({ version: AI_CONSENT_VERSION + 1, at: NOW.toISOString() }))).toBeNull();
    expect(parseAiConsent(JSON.stringify({ version: AI_CONSENT_VERSION - 1, at: NOW.toISOString() }))).toBeNull();
    for (const bad of ['', '{nope', 'null', '"yes"', JSON.stringify({ version: AI_CONSENT_VERSION }), JSON.stringify({ version: AI_CONSENT_VERSION, at: 'soon' }), JSON.stringify({ at: NOW.toISOString() })]) expect(parseAiConsent(bad)).toBeNull();
  });

  it('never throws when storage is blocked', () => {
    const blocked: KeyValueStore = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(loadAiConsent(blocked)).toBeNull();
    expect(() => giveAiConsent(blocked, NOW)).not.toThrow();
    expect(() => withdrawAiConsent(blocked)).not.toThrow();
    expect(() => giveAiConsent(undefined, NOW)).not.toThrow();
  });
});
