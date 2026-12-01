// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as agentPost } from '@/app/api/agent/route';
import { POST as ratingPost } from '@/app/api/place-rating/route';
import { createLimiter, handleAgentRequest } from '@/lib/agent/handler';
import type { Complete } from '@/lib/agent/answer';
import nextConfig from '../../../next.config';
import { aiSummaryEnabled, placeRatingsEnabled } from './switches';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const post = (path: string, body: unknown) => new Request(`https://maaya.example${path}`, { method: 'POST', body: JSON.stringify(body) });

describe('switches', () => {
  it('stay on unless set to the word false', () => {
    for (const on of [undefined, '', 'true', 'yes', '0', 'off']) { expect(aiSummaryEnabled({ AI_SUMMARY_ENABLED: on })).toBe(true); expect(placeRatingsEnabled({ PLACE_RATINGS_ENABLED: on })).toBe(true); }
    for (const off of ['false', 'FALSE', ' False ']) { expect(aiSummaryEnabled({ AI_SUMMARY_ENABLED: off })).toBe(false); expect(placeRatingsEnabled({ PLACE_RATINGS_ENABLED: off })).toBe(false); }
  });

  it('keeps the model from being called when the AI summary is off, and shows the reviewed passages as written', async () => {
    const complete = vi.fn<Complete>().mockResolvedValue({ text: 'x', refused: false });
    const response = await handleAgentRequest(post('/api/agent', { question: 'How do I do a remote power of attorney for cases?', language: 'en', audience: 'egyptian' }), { complete, allow: createLimiter(10, 1000), enabled: false });
    expect(await response.json()).toMatchObject({ kind: 'sources-only' });
    expect(complete).not.toHaveBeenCalled();
  });

  it('applies to the live route through the setting, even with a key present', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'sk-test-key');
    vi.stubEnv('AI_SUMMARY_ENABLED', 'false');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await agentPost(post('/api/agent', { question: 'How do I do a remote power of attorney for cases?', language: 'en', audience: 'egyptian' }));
    expect(await response.json()).toMatchObject({ kind: 'sources-only', reason: 'no-model' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stops Google Places being called when ratings are off, and says unavailable', async () => {
    vi.stubEnv('GOOGLE_PLACES_API_KEY', 'key');
    vi.stubEnv('PLACE_RATINGS_ENABLED', 'false');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await ratingPost(post('/api/place-rating', { name: 'Carrefour', lat: 30.04, lng: 31.23 }));
    expect(await response.json()).toEqual({ kind: 'unavailable' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('security headers on the website build', () => {
  it('stop framing, limit what is sent on, and keep location to this site', async () => {
    const rules = await nextConfig.headers!();
    const headers = Object.fromEntries(rules[0].headers.map(header => [header.key, header.value]));
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['Permissions-Policy']).toContain('geolocation=(self)');
    expect(headers['Permissions-Policy']).toContain('camera=()');
    expect(headers['Strict-Transport-Security']).toMatch(/^max-age=\d+$/);
    expect(headers['Strict-Transport-Security']).not.toContain('includeSubDomains');
  });
});
