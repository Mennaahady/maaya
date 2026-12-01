// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { OPTIONS as agentOptions, POST as agentPost } from '@/app/api/agent/route';
import { OPTIONS as ratingOptions, POST as ratingPost } from '@/app/api/place-rating/route';
import { apiUrl, parseApiBase } from './api-base';
import { allowedOrigins, corsHeaders, preflight, withCors } from './cors';

describe('api base', () => {
  it('is empty on the website, so calls stay on the same site', () => {
    expect(parseApiBase(undefined)).toBe('');
    expect(parseApiBase('')).toBe('');
    expect(apiUrl('/api/agent', '')).toBe('/api/agent');
  });

  it('names the deployed website in the app, keeping only the origin, and refuses anything unsafe', () => {
    expect(parseApiBase('https://maaya.example/some/path')).toBe('https://maaya.example');
    expect(apiUrl('/api/agent', 'https://maaya.example')).toBe('https://maaya.example/api/agent');
    expect(parseApiBase('http://maaya.example')).toBe('');
    expect(parseApiBase('not a url')).toBe('');
    expect(parseApiBase('http://localhost:3000')).toBe('http://localhost:3000');
  });
});

describe('cors', () => {
  it('allows the two app origins and nothing else by default', () => {
    expect(allowedOrigins('')).toEqual(['capacitor://localhost', 'https://localhost']);
    for (const origin of ['capacitor://localhost', 'https://localhost']) expect(corsHeaders(origin)['Access-Control-Allow-Origin']).toBe(origin);
    for (const origin of ['https://evil.example', 'http://localhost', 'capacitor://localhost.evil.example', 'null', '']) expect(corsHeaders(origin)).toEqual({});
    expect(corsHeaders(null)).toEqual({});
  });

  it('adds only https staging origins from the setting, never a wildcard', () => {
    expect(allowedOrigins('https://staging.maaya.example, http://insecure.example, *, https://x.example/path')).toEqual(['capacitor://localhost', 'https://localhost', 'https://staging.maaya.example']);
    expect(Object.values(corsHeaders('capacitor://localhost'))).not.toContain('*');
  });

  it('answers the browser’s check: 204 with headers for an app, 403 for anyone else', () => {
    const ok = preflight(new Request('https://maaya.example/api/agent', { method: 'OPTIONS', headers: { origin: 'capacitor://localhost' } }));
    expect(ok.status).toBe(204);
    expect(ok.headers.get('Access-Control-Allow-Methods')).toBe('POST, OPTIONS');
    expect(ok.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type');
    expect(ok.headers.get('Vary')).toBe('Origin');
    expect(preflight(new Request('https://maaya.example/api/agent', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } })).status).toBe(403);
    expect(preflight(new Request('https://maaya.example/api/agent', { method: 'OPTIONS' })).status).toBe(403);
  });

  it('leaves a same-site response untouched and marks an app response', () => {
    const plain = withCors(Response.json({}), new Request('https://maaya.example/api/agent', { method: 'POST' }));
    expect(plain.headers.get('Access-Control-Allow-Origin')).toBeNull();
    const app = withCors(Response.json({}), new Request('https://maaya.example/api/agent', { method: 'POST', headers: { origin: 'https://localhost' } }));
    expect(app.headers.get('Access-Control-Allow-Origin')).toBe('https://localhost');
  });
});

describe('the two server routes', () => {
  const call = (path: string, body: unknown, origin?: string) => new Request(`https://maaya.example${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}) }, body: JSON.stringify(body) });

  it('answer the app’s preflight, and refuse other origins', () => {
    for (const handler of [agentOptions, ratingOptions]) {
      expect(handler(new Request('https://maaya.example/x', { method: 'OPTIONS', headers: { origin: 'capacitor://localhost' } })).status).toBe(204);
      expect(handler(new Request('https://maaya.example/x', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } })).status).toBe(403);
    }
  });

  it('tell an app caller it may read the reply, and give a website caller no cors headers', async () => {
    const fromApp = await agentPost(call('/api/agent', { question: 'How do I do a remote power of attorney for cases?', language: 'en', audience: 'egyptian' }, 'capacitor://localhost'));
    expect(fromApp.headers.get('Access-Control-Allow-Origin')).toBe('capacitor://localhost');
    expect((await fromApp.json()).kind).toMatch(/sources-only|answer/);
    const fromSite = await agentPost(call('/api/agent', { question: 'remote power of attorney', language: 'en' }));
    expect(fromSite.headers.get('Access-Control-Allow-Origin')).toBeNull();

    const rating = await ratingPost(call('/api/place-rating', { name: 'Carrefour', lat: 30.04, lng: 31.23 }, 'https://localhost'));
    expect(rating.headers.get('Access-Control-Allow-Origin')).toBe('https://localhost');
    expect(await rating.json()).toEqual({ kind: 'unavailable' });
  });
});
