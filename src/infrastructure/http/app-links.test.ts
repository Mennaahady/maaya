// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as androidGet } from '@/app/.well-known/assetlinks.json/route';
import { GET as appleGet } from '@/app/.well-known/apple-app-site-association/route';
import { appleSiteAssociation, assetLinks } from './app-links';

const PRINT = Array.from({ length: 32 }, (_, i) => (i * 7 % 256).toString(16).toUpperCase().padStart(2, '0')).join(':');

afterEach(() => { vi.unstubAllEnvs(); });

describe('Android App Links file', () => {
  it('names the app and its signing fingerprints once both are set', () => {
    expect(assetLinks({ APP_ID: 'com.example.maaya', ANDROID_SHA256_FINGERPRINTS: PRINT })).toEqual([
      { relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'com.example.maaya', sha256_cert_fingerprints: [PRINT] } },
    ]);
  });

  it('keeps only well-formed fingerprints, in capitals, and is off with none or no app id', () => {
    const body = assetLinks({ APP_ID: 'com.example.maaya', ANDROID_SHA256_FINGERPRINTS: `${PRINT.toLowerCase()}, nonsense, AA:BB` });
    expect(body?.[0].target.sha256_cert_fingerprints).toEqual([PRINT]);
    expect(assetLinks({ APP_ID: 'com.example.maaya', ANDROID_SHA256_FINGERPRINTS: 'nonsense' })).toBeNull();
    expect(assetLinks({ ANDROID_SHA256_FINGERPRINTS: PRINT })).toBeNull();
    expect(assetLinks({ APP_ID: 'not an id', ANDROID_SHA256_FINGERPRINTS: PRINT })).toBeNull();
    expect(assetLinks({})).toBeNull();
  });
});

describe('Apple site association file', () => {
  it('lists the app as team id plus app id, for the sign-in return path only', () => {
    expect(appleSiteAssociation({ APP_ID: 'com.example.maaya', APPLE_TEAM_ID: 'abcde12345' })).toEqual({ applinks: { details: [{ appIDs: ['ABCDE12345.com.example.maaya'], components: [{ '/': '/auth/*' }] }] } });
  });

  it('is off without a valid team id or app id', () => {
    for (const env of [{ APP_ID: 'com.example.maaya' }, { APP_ID: 'com.example.maaya', APPLE_TEAM_ID: 'short' }, { APPLE_TEAM_ID: 'ABCDE12345' }, {}]) expect(appleSiteAssociation(env)).toBeNull();
  });
});

describe('the two routes', () => {
  it('answer 404 until configured, as a site with no app should', async () => {
    expect(androidGet().status).toBe(404);
    expect(appleGet().status).toBe(404);
  });

  it('answer with the JSON once configured', async () => {
    vi.stubEnv('APP_ID', 'com.example.maaya');
    vi.stubEnv('ANDROID_SHA256_FINGERPRINTS', PRINT);
    vi.stubEnv('APPLE_TEAM_ID', 'ABCDE12345');
    const android = androidGet();
    expect(android.status).toBe(200);
    expect((await android.json())[0].target.package_name).toBe('com.example.maaya');
    const apple = appleGet();
    expect(apple.status).toBe(200);
    expect((await apple.json()).applinks.details[0].appIDs).toEqual(['ABCDE12345.com.example.maaya']);
  });
});
