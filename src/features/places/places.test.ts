import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { bboxAround, directionsUrl, distanceMeters, formatDistance, isValidPoint, MAX_RADIUS_M } from './geo';
import { buildQuery, classify, fetchPlaces, parseElements, type FetchLike } from './overpass';
import { DIRECTORY_ONLY_KINDS, PLACE_GROUPS, PLACE_KINDS } from './types';

describe('distanceMeters', () => {
  it('is zero for the same point and about 964 m for 0.01 degrees of longitude at latitude 30', () => {
    expect(distanceMeters({ lat: 30, lng: 31 }, { lat: 30, lng: 31 })).toBe(0);
    expect(distanceMeters({ lat: 30, lng: 31 }, { lat: 30, lng: 31.01 })).toBeGreaterThan(955);
    expect(distanceMeters({ lat: 30, lng: 31 }, { lat: 30, lng: 31.01 })).toBeLessThan(975);
  });

  it('is symmetric', () => {
    const a = { lat: 30.05, lng: 31.23 };
    const b = { lat: 29.96, lng: 31.26 };
    expect(distanceMeters(a, b)).toBeCloseTo(distanceMeters(b, a), 6);
  });
});

describe('bboxAround', () => {
  it('builds a box around the point', () => {
    const box = bboxAround({ lat: 30, lng: 31 }, 1000);
    expect(box.south).toBeLessThan(30);
    expect(box.north).toBeGreaterThan(30);
    expect(box.west).toBeLessThan(31);
    expect(box.east).toBeGreaterThan(31);
    expect(distanceMeters({ lat: 30, lng: 31 }, { lat: box.north, lng: 31 })).toBeCloseTo(1000, -1);
  });

  it('caps the radius so one request cannot ask for a city', () => {
    const big = bboxAround({ lat: 30, lng: 31 }, 50_000);
    expect(distanceMeters({ lat: 30, lng: 31 }, { lat: big.north, lng: 31 })).toBeCloseTo(MAX_RADIUS_M, -1);
    const tiny = bboxAround({ lat: 30, lng: 31 }, 1);
    expect(distanceMeters({ lat: 30, lng: 31 }, { lat: tiny.north, lng: 31 })).toBeCloseTo(100, -1);
  });
});

describe('isValidPoint, formatDistance, directionsUrl', () => {
  it('rejects points that are not on Earth', () => {
    expect(isValidPoint({ lat: 30, lng: 31 })).toBe(true);
    expect(isValidPoint({ lat: 91, lng: 31 })).toBe(false);
    expect(isValidPoint({ lat: 30, lng: Number.NaN })).toBe(false);
  });

  it('formats metres and kilometres, in Arabic numerals for Arabic', () => {
    expect(formatDistance(350, 'en')).toMatch(/350\s?m/);
    expect(formatDistance(1500, 'en')).toMatch(/1\.5\s?km/);
    expect(formatDistance(1500, 'ar-EG')).toMatch(/[٠-٩]/);
    expect(formatDistance(3, 'en')).toMatch(/10\s?m/);
  });

  it('builds a Google Maps directions link with the destination', () => {
    expect(directionsUrl({ lat: 30.0444, lng: 31.2357 })).toBe('https://www.google.com/maps/dir/?api=1&destination=30.044400,31.235700');
  });
});

describe('buildQuery', () => {
  const box = { south: 29.95, west: 31.2, north: 29.97, east: 31.22 };

  it('returns nothing when no kind is chosen', () => {
    expect(buildQuery(box, [])).toBe('');
  });

  it('includes the box and the filters of the chosen kinds only', () => {
    const query = buildQuery(box, ['fawry', 'copy']);
    expect(query).toContain('(29.95000,31.20000,29.97000,31.22000)');
    expect(query).toContain('"shop"="copyshop"');
    expect(query).toMatch(/fawry\|فوري/i);
    expect(query).not.toContain('supermarket');
    expect(query).toContain('out center');
  });
});

describe('classify', () => {
  it('prefers Fawry over bank, and recognises Arabic spellings', () => {
    expect(classify({ amenity: 'bank', name: 'Fawry Plus' })).toBe('fawry');
    expect(classify({ shop: 'kiosk', name: 'فوري' })).toBe('fawry');
    expect(classify({ amenity: 'atm', operator: 'FAWRY' })).toBe('fawry');
  });

  it('recognises the other kinds and returns null for the rest', () => {
    expect(classify({ amenity: 'atm' })).toBe('bank');
    expect(classify({ shop: 'supermarket' })).toBe('supermarket');
    expect(classify({ shop: 'copyshop' })).toBe('copy');
    expect(classify({ office: 'government' })).toBe('office');
    expect(classify({ amenity: 'courthouse' })).toBe('office');
    expect(classify({ shop: 'jewelry' })).toBeNull();
    expect(classify({ amenity: 'cafe' })).toBeNull();
  });

  it('recognises the everyday kinds people look for', () => {
    const cases: [Record<string, string>, string][] = [
      [{ shop: 'kiosk' }, 'kiosk'], [{ shop: 'bakery' }, 'bakery'], [{ amenity: 'pharmacy' }, 'pharmacy'], [{ amenity: 'post_office' }, 'post'], [{ amenity: 'police' }, 'police'],
      [{ shop: 'hardware' }, 'hardware'], [{ amenity: 'school' }, 'school'], [{ amenity: 'kindergarten' }, 'nursery'], [{ amenity: 'university' }, 'university'], [{ amenity: 'college' }, 'university'],
      [{ amenity: 'hospital' }, 'hospital'], [{ amenity: 'clinic' }, 'clinic'], [{ amenity: 'dentist' }, 'clinic'], [{ healthcare: 'doctor' }, 'clinic'],
      [{ craft: 'plumber' }, 'plumber'], [{ craft: 'electrician' }, 'electrician'], [{ shop: 'electrical' }, 'electrician'], [{ craft: 'carpenter' }, 'carpenter'], [{ craft: 'hvac' }, 'hvac'],
      [{ shop: 'car_repair' }, 'mechanic'], [{ amenity: 'fuel' }, 'fuel'],
      [{ shop: 'laundry' }, 'laundry'], [{ shop: 'dry_cleaning' }, 'laundry'], [{ craft: 'locksmith' }, 'locksmith'], [{ shop: 'locksmith' }, 'locksmith'],
      [{ craft: 'painter' }, 'painter'], [{ office: 'moving_company' }, 'mover'],
    ];
    for (const [tags, kind] of cases) expect(classify(tags)).toBe(kind);
  });

  // Most corner shops in Cairo are tagged as a convenience store on OpenStreetMap, not as a kiosk.
  it('asks for corner shops under kiosks, and tyre and motorbike repair under mechanics', () => {
    const box = { south: 29.95, west: 31.2, north: 29.97, east: 31.22 };
    expect(buildQuery(box, ['kiosk'])).toContain('["shop"~"^(kiosk|convenience)$"]');
    expect(classify({ shop: 'convenience' })).toBe('kiosk');
    expect(buildQuery(box, ['mechanic'])).toContain('["shop"~"^(car_repair|tyres|motorcycle_repair)$"]');
    expect(classify({ shop: 'tyres' })).toBe('mechanic');
    expect(classify({ shop: 'motorcycle_repair' })).toBe('mechanic');
  });

  it('asks only for the kinds OpenStreetMap can tag, and sends nothing when none of them can be', () => {
    const box = { south: 29.95, west: 31.2, north: 29.97, east: 31.22 };
    expect(buildQuery(box, ['pest'])).toBe('');
    const mixed = buildQuery(box, ['pest', 'laundry']);
    expect(mixed).toContain('["shop"~"^(laundry|dry_cleaning)$"]');
    expect(mixed.split('\n').filter(line => line.startsWith('  nwr')).every(line => line.includes('(29.95000,'))).toBe(true);
  });

  it('keeps Fawry ahead of the kind the shop would otherwise be', () => {
    expect(classify({ shop: 'kiosk', name: 'Fawry' })).toBe('fawry');
  });

  it('has a filter for every kind', () => {
    const box = { south: 29.95, west: 31.2, north: 29.97, east: 31.22 };
    // Cleaning, nanny agencies and pest control have no OpenStreetMap tag: they come from the built-in directory only.
    const noTag = ['cleaning', 'domestic', 'pest'];
    for (const kind of PLACE_KINDS.filter(kind => !noTag.includes(kind))) {
      const query = buildQuery(box, [kind]);
      expect(query).toContain('nwr');
    }
    for (const kind of noTag) expect(buildQuery(box, [kind as (typeof PLACE_KINDS)[number]])).toBe('');
    expect(buildQuery(box, ['plumber'])).toContain('["craft"="plumber"]');
    expect(buildQuery(box, ['kiosk'])).toContain('kiosk|convenience');
    expect(buildQuery(box, ['school'])).toContain('["amenity"="school"]');
  });
});

describe('place groups', () => {
  it('list every kind exactly once, each in one group', () => {
    const listed = PLACE_GROUPS.flatMap(group => [...group.kinds]);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual([...PLACE_KINDS].sort());
    for (const kind of PLACE_KINDS) expect(PLACE_GROUPS.some(group => (group.kinds as readonly string[]).includes(kind))).toBe(true);
  });

  it('match the kinds the database accepts', () => {
    const sql = fs.readFileSync(path.join(process.cwd(), 'supabase/migrations/20261204000000_more_place_kinds.sql'), 'utf8');
    const accepted = [...(/check \(kind in \(([^)]*)\)\)/.exec(sql)?.[1] ?? '').matchAll(/'([a-z]+)'/g)].map(match => match[1]);
    // The home-help kinds are in the built-in directory only: a person cannot add a place of those kinds.
    expect([...accepted].sort()).toEqual(PLACE_KINDS.filter(kind => !DIRECTORY_ONLY_KINDS.includes(kind)).sort());
  });
});

describe('parseElements', () => {
  it('reads nodes and the centre of ways, with Arabic and English names', () => {
    const places = parseElements({
      elements: [
        { type: 'node', id: 1, lat: 29.96, lon: 31.25, tags: { shop: 'supermarket', name: 'Carrefour', 'name:ar': 'كارفور' } },
        { type: 'way', id: 2, center: { lat: 29.961, lon: 31.251 }, tags: { amenity: 'bank', name: 'بنك مصر' } },
      ],
    });
    expect(places).toEqual([
      { id: 'osm-node-1', kind: 'supermarket', nameEn: 'Carrefour', nameAr: 'كارفور', lat: 29.96, lng: 31.25, source: 'osm' },
      { id: 'osm-way-2', kind: 'bank', nameEn: undefined, nameAr: 'بنك مصر', lat: 29.961, lng: 31.251, source: 'osm' },
    ]);
  });

  it('drops items with no position, no recognisable kind or a repeated id, and survives garbage', () => {
    const places = parseElements({
      elements: [
        { type: 'node', id: 1, tags: { shop: 'supermarket' } },
        { type: 'node', id: 2, lat: 1, lon: 1, tags: { shop: 'jewelry' } },
        { type: 'node', id: 3, lat: 1, lon: 1, tags: { shop: 'supermarket' } },
        { type: 'node', id: 3, lat: 1, lon: 1, tags: { shop: 'supermarket' } },
      ],
    });
    expect(places.map(p => p.id)).toEqual(['osm-node-3']);
    for (const bad of [null, undefined, {}, { elements: 'no' }, 42]) expect(parseElements(bad)).toEqual([]);
  });
});

describe('fetchPlaces', () => {
  const box = { south: 29.95, west: 31.2, north: 29.97, east: 31.22 };

  it('posts the query and returns parsed places', async () => {
    const fetchImpl = vi.fn<FetchLike>().mockResolvedValue({ ok: true, status: 200, json: async () => ({ elements: [{ type: 'node', id: 9, lat: 1, lon: 2, tags: { amenity: 'atm' } }] }) });
    const places = await fetchPlaces(box, ['bank'], fetchImpl);
    expect(places).toHaveLength(1);
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(fetchImpl.mock.calls[0][1]?.method).toBe('POST');
    expect(decodeURIComponent(fetchImpl.mock.calls[0][1]?.body ?? '')).toContain('"amenity"="atm"');
  });

  it('does not call the network when no kind is chosen', async () => {
    const fetchImpl = vi.fn<FetchLike>();
    expect(await fetchPlaces(box, [], fetchImpl)).toEqual([]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('throws on a non-OK response from every server so the screen can say so', async () => {
    const fetchImpl: FetchLike = async () => ({ ok: false, status: 429, json: async () => ({}) });
    await expect(fetchPlaces(box, ['bank'], fetchImpl)).rejects.toThrow(/429/);
  });

  it('falls back to the next server when the first is busy', async () => {
    const fetchImpl = vi.fn<FetchLike>()
      .mockResolvedValueOnce({ ok: false, status: 502, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ elements: [{ type: 'node', id: 5, lat: 1, lon: 2, tags: { amenity: 'atm' } }] }) });
    const places = await fetchPlaces(box, ['bank'], fetchImpl, undefined, ['https://a.test', 'https://b.test']);
    expect(places).toHaveLength(1);
    expect(fetchImpl.mock.calls.map(call => call[0])).toEqual(['https://a.test', 'https://b.test']);
  });

  it('gives up on a server that never answers and tries the next', async () => {
    const hang: FetchLike = (_url, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    const ok: FetchLike = async () => ({ ok: true, status: 200, json: async () => ({ elements: [] }) });
    let call = 0;
    const fetchImpl: FetchLike = (url, init) => (call++ === 0 ? hang(url, init) : ok(url, init));
    await expect(fetchPlaces(box, ['bank'], fetchImpl, undefined, ['https://a.test', 'https://b.test'], 20)).resolves.toEqual([]);
    expect(call).toBe(2);
  });

  it('stops at once when the caller cancels', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchImpl = vi.fn<FetchLike>();
    await expect(fetchPlaces(box, ['bank'], fetchImpl, controller.signal)).rejects.toThrow(/cancel/i);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
