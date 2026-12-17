import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ native: true, platform: 'ios', authorize: vi.fn() }));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => env.native, getPlatform: () => env.platform },
  registerPlugin: () => ({ authorize: env.authorize }),
}));

import { appleSheet } from './apple-sign-in';

beforeEach(() => {
  env.native = true;
  env.platform = 'ios';
  env.authorize.mockReset();
});

describe("the iPhone's own Apple sheet", () => {
  it('is not offered on the website or on Android, so those keep the browser page', async () => {
    env.native = false;
    expect(await appleSheet()).toEqual({ ok: false, reason: 'unavailable' });
    env.native = true;
    env.platform = 'android';
    expect(await appleSheet()).toEqual({ ok: false, reason: 'unavailable' });
    expect(env.authorize).not.toHaveBeenCalled();
  });

  it('asks with a fresh random nonce and hands back the token with that same nonce', async () => {
    env.authorize.mockResolvedValue({ identityToken: 'apple-token', givenName: ' Nour ', familyName: null });
    const first = await appleSheet();
    expect(first).toMatchObject({ ok: true, token: 'apple-token', name: { givenName: 'Nour' } });
    const asked = env.authorize.mock.calls[0][0].nonce as string;
    expect(asked).toMatch(/^[0-9a-f]{64}$/);
    expect(first.ok && first.nonce).toBe(asked);
    await appleSheet();
    expect(env.authorize.mock.calls[1][0].nonce).not.toBe(asked);
  });

  it('leaves the name out when Apple gave none', async () => {
    env.authorize.mockResolvedValue({ identityToken: 'apple-token' });
    expect(await appleSheet()).not.toHaveProperty('name');
  });

  it('tells a closed sheet from a sheet that failed', async () => {
    env.authorize.mockRejectedValue(Object.assign(new Error('canceled'), { code: 'canceled' }));
    expect(await appleSheet()).toEqual({ ok: false, reason: 'cancelled' });
    env.authorize.mockRejectedValue(new Error('plugin missing'));
    expect(await appleSheet()).toEqual({ ok: false, reason: 'failed' });
    env.authorize.mockResolvedValue({ identityToken: '' });
    expect(await appleSheet()).toEqual({ ok: false, reason: 'failed' });
  });
});
