// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCK_FROM, stepsLocked } from './lock';

// These tests are about the lock itself, so the switch is on here. monetization.test.ts covers it off.
vi.mock('./monetization', () => ({ MONETIZATION: true }));

const ALIAS = '@/knowledge/procedures/app-catalog';
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

async function load(env: { STEPS_NEED_PLUS?: string; MAAYA_NATIVE_BUILD?: string }) {
  vi.resetModules();
  vi.stubEnv('STEPS_NEED_PLUS', env.STEPS_NEED_PLUS ?? '');
  vi.stubEnv('MAAYA_NATIVE_BUILD', env.MAAYA_NATIVE_BUILD ?? '');
  const config = (await import('../../../next.config')).default;
  return (config.turbopack?.resolveAlias ?? {}) as Record<string, unknown>;
}

describe('the website’s lock', () => {
  it('is on only when the setting is exactly 1', () => {
    expect(stepsLocked({ STEPS_NEED_PLUS: '1' })).toBe(true);
    expect(stepsLocked({ STEPS_NEED_PLUS: 'true' })).toBe(false);
    expect(stepsLocked({})).toBe(false);
    expect(LOCK_FROM).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('swaps the catalog only when the lock is on', async () => {
    expect((await load({ STEPS_NEED_PLUS: '1' }))[ALIAS]).toBe('./src/knowledge/procedures/app-catalog.preview.ts');
    expect((await load({}))[ALIAS]).toBeUndefined();
  });

  it('never swaps it in the phone app build', async () => {
    expect((await load({ STEPS_NEED_PLUS: '1', MAAYA_NATIVE_BUILD: '1' }))[ALIAS]).toBeUndefined();
  });
});
