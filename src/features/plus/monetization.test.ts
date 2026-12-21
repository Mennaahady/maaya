// @vitest-environment node
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MONETIZATION } from './monetization';
import { stepsLocked } from './lock';
import { plusEnabled } from './server';

const ALIAS = '@/knowledge/procedures/app-catalog';
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

/** The settings that switch the lock on, as they stood on the host while Plus was being sold. */
const LEFT_ON = { STEPS_NEED_PLUS: '1' };

describe('nothing is sold while the switch is off', () => {
  it('is off', () => {
    // Turning it on again is a decision with a plan behind it, and then this line changes with it.
    expect(MONETIZATION).toBe(false);
  });

  it('keeps the website open even if the lock setting is still on the host', () => {
    expect(stepsLocked(LEFT_ON)).toBe(false);
  });

  it('builds the website with the whole catalog even if the lock setting is still on the host', async () => {
    vi.resetModules();
    vi.stubEnv('STEPS_NEED_PLUS', '1');
    vi.stubEnv('MAAYA_NATIVE_BUILD', '');
    const config = (await import('../../../next.config')).default;
    expect((config.turbopack?.resolveAlias ?? {})[ALIAS]).toBeUndefined();
  });

  it('has no way to sell inside a store app: no purchase plugin in the package, the Android project, the iPhone project or the config', () => {
    for (const file of ['package.json', 'android/app/capacitor.build.gradle', 'android/capacitor.settings.gradle', 'ios/App/CapApp-SPM/Package.swift', 'capacitor.config.ts', 'src/infrastructure/app-update/shell.json']) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/native-purchases|NativePurchases/i);
    }
  });

  it('starts no payment even with every payment key set: the checkout answers that it is not available', async () => {
    for (const [name, value] of Object.entries({ KASHIER_MERCHANT_ID: 'MID-1', KASHIER_SECRET_KEY: 'secret', KASHIER_API_KEY: 'api-key', SUPABASE_SERVICE_ROLE_KEY: 'service-role-key-of-some-length', NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-of-some-length-1234', SITE_URL: 'https://maayaapp.com' })) vi.stubEnv(name, value);
    // The keys alone would let a payment start, so the refusal below is the switch's doing.
    expect(plusEnabled()).toBe(true);
    const { POST } = await import('@/app/api/plus/checkout/route');
    const response = await POST(new Request('https://maayaapp.com/api/plus/checkout', { method: 'POST', headers: { authorization: 'Bearer token' }, body: JSON.stringify({ pass: 'month', language: 'en' }) }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'unavailable' });
  });
});
