import { describe, expect, it } from 'vitest';
import type { KeyValueStore } from '@/features/journey/storage';
import { AUDIENCE_KEY, AUDIENCES, isAudience, loadAudience, parseAudience, PLACE_DEFAULTS, PLACE_DEFAULTS_UNSET, saveAudience } from './audience';
import { PLACE_KINDS } from '@/features/places/types';

function fakeStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; }, removeItem: key => { delete data[key]; } };
}

describe('audience', () => {
  it('accepts only the three known audiences', () => {
    for (const audience of AUDIENCES) expect(isAudience(audience)).toBe(true);
    for (const bad of ['', 'visitor', 'EGYPTIAN', 42, null, undefined]) expect(isAudience(bad)).toBe(false);
    expect(parseAudience('tourist')).toBe('tourist');
    expect(parseAudience('hacker')).toBeNull();
    expect(parseAudience(null)).toBeNull();
  });

  it('gives every audience place defaults made only of known kinds', () => {
    for (const audience of AUDIENCES) {
      expect(PLACE_DEFAULTS[audience].length).toBeGreaterThan(0);
      for (const kind of PLACE_DEFAULTS[audience]) expect(PLACE_KINDS).toContain(kind);
    }
  });

  it('shows kiosks and corner shops in every everyday view, including before anyone says who they are', () => {
    for (const audience of AUDIENCES) expect(PLACE_DEFAULTS[audience]).toContain('kiosk');
    expect(PLACE_DEFAULTS_UNSET).toContain('kiosk');
  });

  it('saves, loads and clears the choice', () => {
    const store = fakeStore();
    saveAudience(store, 'expat');
    expect(store.data[AUDIENCE_KEY]).toBe('expat');
    expect(loadAudience(store)).toBe('expat');
    saveAudience(store, null);
    expect(loadAudience(store)).toBeNull();
  });

  it('ignores a damaged saved value and survives blocked storage', () => {
    expect(loadAudience(fakeStore({ [AUDIENCE_KEY]: 'nonsense' }))).toBeNull();
    const blocked: KeyValueStore = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(loadAudience(blocked)).toBeNull();
    expect(loadAudience(undefined)).toBeNull();
    expect(() => saveAudience(blocked, 'tourist')).not.toThrow();
  });
});
