import { describe, expect, it } from 'vitest';
import { clearReturn, loadReturn, RETURN_KEY, RETURN_MINUTES, saveReturn } from './return-target';

const memoryStore = () => { const data = new Map<string, string>(); return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); } }; };
const check = { views: ['home', 'journeys', 'share', 'account', 'office-giza'], isProcedure: (id: string) => id === 'national-id-renew' };
const now = Date.UTC(2026, 11, 25, 10);

describe('where to return after signing in', () => {
  it('keeps a screen and a service id, and gives them back', () => {
    const store = memoryStore();
    saveReturn(store, { back: 'journeys', share: { procedureId: 'national-id-renew' } }, now);
    expect(loadReturn(store, check, now + 60_000)).toEqual({ back: 'journeys', share: { procedureId: 'national-id-renew' }, at: now });
  });

  it('is gone once cleared', () => {
    const store = memoryStore();
    saveReturn(store, { back: 'share' }, now);
    clearReturn(store);
    expect(store.getItem(RETURN_KEY)).toBeNull();
    expect(loadReturn(store, check, now)).toBeNull();
  });

  it('expires after thirty minutes', () => {
    const store = memoryStore();
    saveReturn(store, { back: 'journeys' }, now);
    expect(loadReturn(store, check, now + (RETURN_MINUTES - 1) * 60_000)).not.toBeNull();
    expect(loadReturn(store, check, now + (RETURN_MINUTES + 1) * 60_000)).toBeNull();
  });

  it('refuses anything that is not one of our screens, a web address, or a service we do not have', () => {
    const store = memoryStore();
    for (const bad of [
      { back: 'https://example.com', at: now },
      { back: '//evil.example', at: now },
      { back: 'javascript:alert(1)', at: now },
      { back: 'account', at: now },
      { back: 'journeys', share: { procedureId: 'not-a-service' }, at: now },
      { back: 'journeys', share: 'yes', at: now },
      { back: 'journeys', at: 'today' },
      { back: 'journeys', at: now + 10 * 60_000 },
      { back: 7, at: now },
    ]) {
      store.setItem(RETURN_KEY, JSON.stringify(bad));
      expect(loadReturn(store, check, now), JSON.stringify(bad)).toBeNull();
    }
    store.setItem(RETURN_KEY, '{broken');
    expect(loadReturn(store, check, now)).toBeNull();
  });

  it('works from memory when storage is blocked, and stores nothing but the screen and the service id', () => {
    const blocked = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } };
    saveReturn(blocked, { back: 'journeys' }, now);
    expect(loadReturn(blocked, check, now)?.back).toBe('journeys');
    clearReturn(blocked);
    expect(loadReturn(blocked, check, now)).toBeNull();
    const store = memoryStore();
    saveReturn(store, { back: 'journeys', share: { procedureId: null } }, now);
    expect(Object.keys(JSON.parse(store.getItem(RETURN_KEY)!)).sort()).toEqual(['at', 'back', 'share']);
    clearReturn(store);
  });
});
