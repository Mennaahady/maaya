import { describe, expect, it, vi } from 'vitest';
import { createLimiter } from '@/lib/agent/handler';
import { handleRatingRequest } from './handler';
import { fetchLicensedRating, matchLicensed, PLACES_URL, type PlacesFetch } from './licensed';
import { rankPlaces, summarizeRatings, type PlaceRatingReport, type RatingSummary } from './ratings';

const NOW = new Date('2026-12-01T10:00:00Z');
const report = (accountId: string, stars: number, at = '2026-11-20T10:00:00Z', placeId = 'osm-node-1'): PlaceRatingReport => ({ accountId, placeId, stars, at });

describe('summarizeRatings', () => {
  it('shows nothing until five different people have rated', () => {
    const four = ['a', 'b', 'c', 'd'].map(id => report(id, 5));
    expect(summarizeRatings(four, 'osm-node-1', NOW)).toEqual({ status: 'insufficient', count: 4, needed: 5 });
  });

  it('gives the mean to one decimal and the spread once there are enough', () => {
    const five = [5, 5, 4, 4, 3].map((stars, index) => report(`p${index}`, stars));
    expect(summarizeRatings(five, 'osm-node-1', NOW)).toEqual({ status: 'ok', count: 5, mean: 4.2, distribution: { 1: 0, 2: 0, 3: 1, 4: 2, 5: 2 } });
  });

  it('counts one person once, using their latest rating', () => {
    const reports = [report('a', 1, '2026-10-01T10:00:00Z'), report('a', 5, '2026-11-25T10:00:00Z'), ...['b', 'c', 'd', 'e'].map(id => report(id, 5))];
    expect(summarizeRatings(reports, 'osm-node-1', NOW)).toMatchObject({ status: 'ok', count: 5, mean: 5 });
    expect(summarizeRatings(Array.from({ length: 10 }, () => report('same', 5)), 'osm-node-1', NOW)).toMatchObject({ status: 'insufficient', count: 1 });
  });

  it('ignores other places, old ratings, future ratings and ratings outside 1 to 5', () => {
    const noise = [report('a', 5, '2026-11-20T10:00:00Z', 'other'), report('b', 5, '2024-01-01T00:00:00Z'), report('c', 5, '2027-01-01T00:00:00Z'), report('d', 0), report('e', 6), report('f', 4.5), report('g', 5, 'soon')];
    expect(summarizeRatings(noise, 'osm-node-1', NOW)).toMatchObject({ status: 'insufficient', count: 0 });
  });
});

describe('rankPlaces', () => {
  const items = [{ place: { id: 'far-good' }, meters: 900 }, { place: { id: 'near-none' }, meters: 100 }, { place: { id: 'mid-ok' }, meters: 400 }, { place: { id: 'near-best' }, meters: 300 }];
  const ok = (mean: number, count = 5): RatingSummary => ({ status: 'ok', count, mean, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
  const summaries = { 'far-good': ok(4.8), 'mid-ok': ok(3.5), 'near-best': ok(4.8, 20), 'near-none': { status: 'insufficient', count: 1, needed: 5 } as RatingSummary };

  it('orders by distance in closest mode', () => {
    expect(rankPlaces(items, summaries, 'closest').map(i => i.place.id)).toEqual(['near-none', 'near-best', 'mid-ok', 'far-good']);
  });

  it('puts well-rated places first in rated mode, ties by count, and unrated places after by distance', () => {
    expect(rankPlaces(items, summaries, 'rated').map(i => i.place.id)).toEqual(['near-best', 'far-good', 'mid-ok', 'near-none']);
  });

  it('does not rank an unrated place below a rated bad one by treating it as bad', () => {
    expect(rankPlaces(items, { 'mid-ok': ok(1.2) }, 'rated').map(i => i.place.id)[0]).toBe('mid-ok');
  });
});

const target = { name: 'Carrefour Express', lat: 30.045, lng: 31.236 };
const result = (over: object = {}) => ({ displayName: { text: 'Carrefour Express Tahrir' }, rating: 4.3, userRatingCount: 812, googleMapsUri: 'https://maps.google.com/?cid=1', location: { latitude: 30.0451, longitude: 31.2361 }, ...over });

describe('matchLicensed', () => {
  it('returns the rating of a result that is close by and shares a word of the name', () => {
    expect(matchLicensed({ places: [result()] }, target, NOW)).toEqual({ provider: 'google', name: 'Carrefour Express Tahrir', rating: 4.3, count: 812, url: 'https://maps.google.com/?cid=1', fetchedAt: NOW.toISOString() });
  });

  it('rejects a result that is the right name but too far, or close but a different name', () => {
    expect(matchLicensed({ places: [result({ location: { latitude: 30.06, longitude: 31.25 } })] }, target)).toBeNull();
    expect(matchLicensed({ places: [result({ displayName: { text: 'Bakery Al Nour' } })] }, target)).toBeNull();
  });

  it('prefers the nearest of several matches', () => {
    const near = result({ displayName: { text: 'Carrefour Express' }, rating: 3.9, location: { latitude: 30.04501, longitude: 31.23601 } });
    expect(matchLicensed({ places: [result(), near] }, target)?.rating).toBe(3.9);
  });

  it('rejects bad ratings, no reviews, non-https links, a nameless target and garbage', () => {
    for (const bad of [{ rating: 0 }, { rating: 6 }, { rating: 'high' }, { userRatingCount: 0 }, { userRatingCount: 1.5 }, { googleMapsUri: 'http://maps.example' }, { googleMapsUri: undefined }]) {
      expect(matchLicensed({ places: [result(bad)] }, target)).toBeNull();
    }
    expect(matchLicensed({ places: [result()] }, { ...target, name: 'AB' })).toBeNull();
    for (const garbage of [null, undefined, {}, { places: 'no' }, 7]) expect(matchLicensed(garbage, target)).toBeNull();
  });

  it('matches Arabic names across spelling variants', () => {
    const ar = { name: 'كارفور أكسبرس', lat: 30.045, lng: 31.236 };
    expect(matchLicensed({ places: [result({ displayName: { text: 'كارفور اكسبرس' } })] }, ar)).not.toBeNull();
  });
});

describe('fetchLicensedRating', () => {
  it('posts a text search biased to the place, asking only for the fields it shows', async () => {
    const fetchImpl = vi.fn<PlacesFetch>().mockResolvedValue({ ok: true, status: 200, json: async () => ({ places: [result()] }) });
    const rating = await fetchLicensedRating(target, 'KEY', fetchImpl, NOW);
    expect(rating?.rating).toBe(4.3);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(PLACES_URL);
    expect(init.headers['X-Goog-Api-Key']).toBe('KEY');
    expect(init.headers['X-Goog-FieldMask']).not.toMatch(/reviews/);
    expect(JSON.parse(init.body)).toMatchObject({ textQuery: 'Carrefour Express', locationBias: { circle: { center: { latitude: 30.045, longitude: 31.236 } } } });
  });

  it('throws on a non-OK response', async () => {
    await expect(fetchLicensedRating(target, 'KEY', async () => ({ ok: false, status: 403, json: async () => ({}) }))).rejects.toThrow(/403/);
  });
});

describe('handleRatingRequest', () => {
  const post = (body: unknown) => new Request('http://localhost/api/place-rating', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
  const base = { allow: () => true, now: () => NOW };
  const ok: PlacesFetch = async () => ({ ok: true, status: 200, json: async () => ({ places: [result()] }) });

  it('returns the rating, uncached', async () => {
    const response = await handleRatingRequest(post(target), { ...base, apiKey: 'KEY', fetchImpl: ok });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toMatchObject({ kind: 'rating', rating: { provider: 'google', rating: 4.3 } });
  });

  it('says unavailable with no key, and never calls the provider', async () => {
    const fetchImpl = vi.fn<PlacesFetch>();
    expect(await (await handleRatingRequest(post(target), { ...base, fetchImpl })).json()).toEqual({ kind: 'unavailable' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('says none when nothing matches, and unavailable when the provider fails', async () => {
    expect(await (await handleRatingRequest(post(target), { ...base, apiKey: 'KEY', fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ places: [] }) }) })).json()).toEqual({ kind: 'none' });
    expect(await (await handleRatingRequest(post(target), { ...base, apiKey: 'KEY', fetchImpl: async () => { throw new Error('down'); } })).json()).toEqual({ kind: 'unavailable' });
  });

  it('rejects bad input and rate-limits', async () => {
    for (const bad of ['{nope', { lat: 30, lng: 31 }, { name: 'X', lat: 200, lng: 31 }, { name: 'X', lat: 'a', lng: 31 }, { name: 'x'.repeat(200), lat: 30, lng: 31 }]) {
      expect((await handleRatingRequest(post(bad), { ...base, apiKey: 'KEY', fetchImpl: ok })).status).toBe(400);
    }
    expect((await handleRatingRequest(post(target), { allow: createLimiter(0, 1000), apiKey: 'KEY', fetchImpl: ok })).status).toBe(429);
  });
});
