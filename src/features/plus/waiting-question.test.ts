import { afterEach, describe, expect, it } from 'vitest';
import { clearWaiting, loadWaiting, saveWaiting } from './waiting-question';

afterEach(() => window.localStorage.clear());

describe('A follow-up waiting for Plus', () => {
  const store = window.localStorage;

  it('is kept for a day, then dropped', () => {
    saveWaiting(store, 'Which office?', 1000);
    expect(loadWaiting(store, 1000 + 86_399_000)).toBe('Which office?');
    expect(loadWaiting(store, 1000 + 86_400_000)).toBeNull();
  });

  it('is gone once cleared, and a broken entry reads as nothing', () => {
    saveWaiting(store, 'Which office?');
    clearWaiting(store);
    expect(loadWaiting(store)).toBeNull();
    store.setItem('maaya.follow-up.v1', '{oops');
    expect(loadWaiting(store)).toBeNull();
    expect(loadWaiting(null)).toBeNull();
  });
});
