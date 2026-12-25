// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchDirectory, mergePlaces, parseTile, resetDirectoryCache, tilesFor, type DirectoryIndex, type FetchJson } from './directory';
import { PLACE_KINDS, type Place } from './types';

const INDEX: DirectoryIndex = { release: '2026-11-18.0', builtOn: '2026-12-02', source: 'Overture', license: 'CDLA-Permissive-2.0', cell: 0.02, bounds: { south: 29.75, west: 30.85, north: 30.3, east: 31.75 }, tiles: 1, places: 2, counts: {} };
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const missing = { ok: false, status: 404, json: async () => ({}) };

beforeEach(() => resetDirectoryCache());

describe('tilesFor', () => {
  it('covers a box with the tiles it touches, and none outside the directory', () => {
    const box = { south: 30.04, west: 31.23, north: 30.05, east: 31.25 };
    const tiles = tilesFor(box, INDEX);
    expect(tiles).toContainEqual({ x: Math.floor((31.23 - 30.85) / 0.02), y: Math.floor((30.04 - 29.75) / 0.02) });
    expect(tiles.length).toBeGreaterThanOrEqual(1);
    expect(tiles.length).toBeLessThanOrEqual(4);
    expect(tilesFor({ south: 31.2, west: 29.9, north: 31.21, east: 29.91 }, INDEX)).toEqual([]);
    expect(tilesFor({ south: 25, west: 31.2, north: 25.01, east: 31.21 }, INDEX)).toEqual([]);
  });

  it('clips a box that sticks out of the directory instead of asking for tiles that cannot exist', () => {
    const tiles = tilesFor({ south: 30.29, west: 31.74, north: 30.4, east: 31.9 }, INDEX);
    const maxX = Math.floor((31.75 - 30.85) / 0.02);
    const maxY = Math.floor((30.3 - 29.75) / 0.02);
    for (const tile of tiles) { expect(tile.x).toBeLessThanOrEqual(maxX); expect(tile.y).toBeLessThanOrEqual(maxY); }
    expect(tiles.length).toBeGreaterThan(0);
  });
});

describe('parseTile', () => {
  it('turns rows into directory places and drops rows that are not shaped right', () => {
    const places = parseTile([
      ['abc', 'plumber', 30.04, 31.23, 'Hassan', 'حسن', '+20100', 80],
      ['def', 'school', 30.05, 31.24, '', 'مدرسة النيل', '', 55],
      ['bad-kind', 'casino', 30.04, 31.23, 'X', '', '', 90],
      ['no-name', 'bank', 30.04, 31.23, '', '', '', 90],
      ['short', 'bank', 30.04],
      'junk',
      ['str-pos', 'bank', '30.04', 31.23, 'X', '', '', 90],
    ]);
    expect(places.map(place => place.id)).toEqual(['dir-abc', 'dir-def']);
    expect(places[0]).toMatchObject({ kind: 'plumber', nameEn: 'Hassan', nameAr: 'حسن', phone: '+20100', source: 'directory', confidence: 80 });
    expect(places[1].nameEn).toBeUndefined();
    expect(places[1].phone).toBeUndefined();
    for (const bad of [null, undefined, {}, 'x', 5]) expect(parseTile(bad)).toEqual([]);
  });
});

describe('fetchDirectory', () => {
  const tile = [['a1', 'plumber', 30.0445, 31.2358, 'Near', '', '+201', 70], ['a2', 'school', 30.0446, 31.2359, 'Nile School', '', '', 70], ['a3', 'plumber', 30.1, 31.5, 'Far', '', '', 70]];
  const box = { south: 30.04, west: 31.23, north: 30.05, east: 31.24 };

  it('loads only the tiles in view, keeps the kinds asked for, and stays inside the box', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('index.json') ? ok(INDEX) : ok(tile)));
    const result = await fetchDirectory(box, ['plumber'], fetchMock as unknown as FetchJson);
    expect(result.covered).toBe(true);
    expect(result.release).toBe('2026-11-18.0');
    expect(result.places.map(place => place.nameEn)).toEqual(['Near']);
    const urls = fetchMock.mock.calls.map(call => call[0]);
    expect(urls[0]).toBe('/places/index.json');
    expect(urls.slice(1).every(url => /^\/places\/tiles\/\d+_\d+\.json$/.test(url))).toBe(true);
  });

  it('loads each tile once and reuses it for the next search', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('index.json') ? ok(INDEX) : ok(tile)));
    await fetchDirectory(box, ['plumber'], fetchMock as unknown as FetchJson);
    const first = fetchMock.mock.calls.length;
    await fetchDirectory(box, ['school'], fetchMock as unknown as FetchJson);
    expect(fetchMock.mock.calls.length).toBe(first);
  });

  it('treats a missing tile as an empty square, and says so outside the covered area', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('index.json') ? ok(INDEX) : missing)) as unknown as FetchJson;
    expect(await fetchDirectory(box, ['plumber'], fetchMock)).toMatchObject({ places: [], covered: true });
    const alexandria = { south: 31.19, west: 29.9, north: 31.2, east: 29.92 };
    expect(await fetchDirectory(alexandria, ['plumber'], fetchMock)).toMatchObject({ places: [], covered: false });
  });

  it('asks for nothing when no kind is chosen, and throws when the directory cannot load', async () => {
    const never = vi.fn();
    expect(await fetchDirectory(box, [], never as unknown as FetchJson)).toEqual({ places: [], covered: true });
    expect(never).not.toHaveBeenCalled();
    await expect(fetchDirectory(box, ['plumber'], (async () => ({ ok: false, status: 500, json: async () => ({}) })) as unknown as FetchJson)).rejects.toThrow(/500/);
    resetDirectoryCache();
    await expect(fetchDirectory(box, ['plumber'], (async () => ok({ nonsense: true })) as unknown as FetchJson)).rejects.toThrow(/expected shape/);
  });

  it('tries the index again after a failure instead of remembering it', async () => {
    let calls = 0;
    const flaky = (async (url: string) => {
      if (url.endsWith('index.json')) { calls += 1; return calls === 1 ? { ok: false, status: 503, json: async () => ({}) } : ok(INDEX); }
      return ok(tile);
    }) as unknown as FetchJson;
    await expect(fetchDirectory(box, ['plumber'], flaky)).rejects.toThrow();
    expect((await fetchDirectory(box, ['plumber'], flaky)).places).toHaveLength(1);
  });
});

describe('cities beside Greater Cairo', () => {
  const ALEXANDRIA = { south: 31.05, west: 29.75, north: 31.35, east: 30.1 };
  const WITH_CITIES: DirectoryIndex = { ...INDEX, areas: [{ id: 'alexandria', bounds: ALEXANDRIA, tiles: 1, places: 1, counts: {} }] };
  const alexBox = { south: 31.2, west: 29.9, north: 31.21, east: 29.91 };
  const alexTile = [['b1', 'pharmacy', 31.2005, 29.9005, 'Alex Pharmacy', '', '+203', 70], ['b2', 'pharmacy', 31.3, 30.0, 'Far Pharmacy', '', '', 70]];
  const cairoBox = { south: 30.04, west: 31.23, north: 30.05, east: 31.24 };

  it('loads a city from its own folder, counting tiles from the city’s own corner', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('index.json') ? ok(WITH_CITIES) : ok(alexTile)));
    const result = await fetchDirectory(alexBox, ['pharmacy'], fetchMock as unknown as FetchJson);
    expect(result.covered).toBe(true);
    expect(result.places.map(place => place.nameEn)).toEqual(['Alex Pharmacy']);
    const x = Math.floor((29.9 - ALEXANDRIA.west) / 0.02);
    const y = Math.floor((31.2 - ALEXANDRIA.south) / 0.02);
    expect(fetchMock.mock.calls.map(call => call[0])).toContain(`/places/alexandria/tiles/${x}_${y}.json`);
  });

  it('asks for no city tile when the map is over Cairo', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('index.json') ? ok(WITH_CITIES) : ok([])));
    await fetchDirectory(cairoBox, ['pharmacy'], fetchMock as unknown as FetchJson);
    expect(fetchMock.mock.calls.map(call => call[0]).slice(1).every(url => url.startsWith('/places/tiles/'))).toBe(true);
  });

  it('keeps a Cairo tile and a city tile with the same numbers apart', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('index.json') ? ok(WITH_CITIES) : ok([])));
    // The same tile numbers in two areas: a box that touches tile 0_0 of Greater Cairo and of Alexandria.
    await fetchDirectory({ south: 29.75, west: 30.85, north: 29.76, east: 30.86 }, ['pharmacy'], fetchMock as unknown as FetchJson);
    await fetchDirectory({ south: 31.05, west: 29.75, north: 31.06, east: 29.76 }, ['pharmacy'], fetchMock as unknown as FetchJson);
    const tileUrls = fetchMock.mock.calls.map(call => call[0]).filter(url => url.includes('tiles/'));
    expect(tileUrls).toContain('/places/tiles/0_0.json');
    expect(tileUrls).toContain('/places/alexandria/tiles/0_0.json');
  });

  it('still serves Greater Cairo when a city entry is not shaped right, and calls the city uncovered', async () => {
    const broken = { ...INDEX, areas: [{ id: 'Not A Folder', bounds: ALEXANDRIA }, { id: 'alexandria' }, 'junk', null] };
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('index.json') ? ok(broken) : ok([['a1', 'plumber', 30.0445, 31.2358, 'Near', '', '', 70]])));
    expect((await fetchDirectory(cairoBox, ['plumber'], fetchMock as unknown as FetchJson)).places).toHaveLength(1);
    expect(await fetchDirectory(alexBox, ['pharmacy'], fetchMock as unknown as FetchJson)).toMatchObject({ places: [], covered: false });
  });

  it('says an area outside Cairo and every city is not covered', async () => {
    const fetchMock = vi.fn(async (url: string) => (url.endsWith('index.json') ? ok(WITH_CITIES) : missing)) as unknown as FetchJson;
    const luxor = { south: 25.69, west: 32.63, north: 25.7, east: 32.65 };
    expect(await fetchDirectory(luxor, ['pharmacy'], fetchMock)).toMatchObject({ places: [], covered: false });
  });
});

describe('mergePlaces', () => {
  const base = { lat: 30.0445, lng: 31.2358 };
  const directory: Place = { id: 'dir-1', kind: 'pharmacy', nameEn: 'Seif', ...base, source: 'directory', phone: '+20100' };

  it('keeps the directory listing and drops the same place from OpenStreetMap, but keeps different ones', () => {
    const sameSpot: Place = { id: 'osm-node-1', kind: 'pharmacy', nameEn: 'Seif Pharmacy', lat: base.lat + 0.0001, lng: base.lng, source: 'osm' };
    const otherKind: Place = { id: 'osm-node-2', kind: 'bank', nameEn: 'Bank', ...base, source: 'osm' };
    const farAway: Place = { id: 'osm-node-3', kind: 'pharmacy', nameEn: 'Other', lat: base.lat + 0.01, lng: base.lng, source: 'osm' };
    expect(mergePlaces([directory], [sameSpot, otherKind, farAway]).map(place => place.id)).toEqual(['dir-1', 'osm-node-2', 'osm-node-3']);
  });
});

describe('the built directory files', () => {
  const root = path.join(process.cwd(), 'public', 'places');
  const index = JSON.parse(fs.readFileSync(path.join(root, 'index.json'), 'utf8')) as DirectoryIndex;
  const files = fs.readdirSync(path.join(root, 'tiles'));
  const rowsOf = (file: string) => JSON.parse(fs.readFileSync(path.join(root, 'tiles', file), 'utf8')) as unknown[][];

  it('names its source and licence, and its counts add up to the places in the tiles', () => {
    expect(index.license).toBe('CDLA-Permissive-2.0');
    expect(index.source).toMatch(/Overture/);
    expect(files).toHaveLength(index.tiles);
    let total = 0;
    const counts: Record<string, number> = {};
    for (const file of files) {
      for (const row of rowsOf(file)) { total += 1; counts[row[1] as string] = (counts[row[1] as string] ?? 0) + 1; }
    }
    expect(total).toBe(index.places);
    expect(counts).toEqual(index.counts);
  });

  it('holds only valid rows: a known kind, a name, and a position inside the tile it is stored in', () => {
    const ids = new Set<string>();
    const kinds = new Set<string>(PLACE_KINDS);
    // Problems are collected and checked once: an assertion per field would be far too slow over every row.
    const problems: string[] = [];
    for (const file of files) {
      const [x, y] = file.replace('.json', '').split('_').map(Number);
      const rows = rowsOf(file);
      if (parseTile(rows).length !== rows.length) problems.push(file + ': a row the app would drop');
      for (const row of rows) {
        const [id, kind, lat, lng, en, ar] = row as [string, string, number, number, string, string];
        if (!kinds.has(kind)) problems.push(id + ': unknown kind ' + kind);
        if (!en && !ar) problems.push(id + ': no name');
        if (Math.floor((lng - index.bounds.west) / index.cell) !== x || Math.floor((lat - index.bounds.south) / index.cell) !== y) problems.push(id + ': in the wrong tile ' + file);
        if (ids.has(id)) problems.push(id + ': repeated');
        ids.add(id);
      }
    }
    expect(problems.slice(0, 20)).toEqual([]);
  });

  // A shop that calls itself a kiosk, a mini market or a بقالة is a corner shop, whatever the dataset filed it as.
  it('lists shops named as corner shops under kiosks, not under supermarkets', () => {
    const corner = /(^|[^a-zA-Z؀-ۿ])(كشك|اكشاك|أكشاك|kiosk|ميني ماركت|مينى ماركت|mini ?market|بقالة|بقاله)([^a-zA-Z؀-ۿ]|$)/i;
    const big = /سوبر|هايبر|super|hyper/i;
    const wrong = files.flatMap(rowsOf).filter(row => row[1] === 'supermarket' && [row[4], row[5]].some(name => corner.test(String(name)) && !big.test(String(name))));
    expect(wrong.map(row => String(row[5] || row[4])).slice(0, 10)).toEqual([]);
  });

  it('covers the kinds people ask for, and keeps only a phone number as contact', () => {
    for (const kind of ['school', 'clinic', 'pharmacy', 'mechanic', 'bank', 'hospital', 'plumber', 'electrician', 'kiosk']) expect(index.counts[kind]).toBeGreaterThan(0);
    for (const file of files.slice(0, 40)) for (const row of rowsOf(file)) expect(String(row[6])).toMatch(/^[+\d\s()-]*$/);
  });

  // Cleaning, movers, pest control, laundry, painters, locksmiths and nanny agencies (added 24 December 2026).
  describe('home help kinds', () => {
    const HOME = ['cleaning', 'domestic', 'pest', 'mover', 'laundry', 'painter', 'locksmith'];
    const readTiles = (folder: string) => fs.readdirSync(folder).flatMap(file => JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8')) as unknown[][]);
    const everyRow = [path.join(root, 'tiles'), ...(index.areas ?? []).map(area => path.join(root, area.id, 'tiles'))].flatMap(readTiles);
    const homeRows = everyRow.filter(row => HOME.includes(String(row[1])));

    it('has the kinds people look for in Greater Cairo and Giza', () => {
      for (const kind of ['cleaning', 'pest', 'mover', 'laundry', 'painter']) expect(index.counts[kind], kind).toBeGreaterThan(0);
      expect(index.counts.mover).toBeGreaterThan(50);
      // Real agencies exist, spelled «مكتب خدم وشغالات ومربيات ...» with the و attached to the word.
      expect(index.counts.domestic, 'domestic').toBeGreaterThan(0);
    });

    it('keeps shops and firms that are not cleaning services out of the cleaning list', () => {
      const notCleaning = /منظفات|قطع غيار|السيارات|حراسة|بوتاجاز|بوتجاز|أكلات|اكلات|اليكتريك|detergent|car wash|security/i;
      expect(homeRows.filter(row => row[1] === 'cleaning' && notCleaning.test([row[4], row[5]].join(' '))).map(row => String(row[5] || row[4]))).toEqual([]);
    });

    it('lists a phone number for every home help place: a service you cannot call is no help', () => {
      expect(homeRows.length).toBeGreaterThan(0);
      expect(homeRows.filter(row => String(row[6]).trim() === '').map(row => String(row[0])).slice(0, 10)).toEqual([]);
    });

    // Some listings are search spam: a phone number written into the name, or one number repeated on dozens of rows.
    it('has no phone number written into a name', () => {
      const spam = /(?:[0-9٠-٩][\s\-.]?){8,}/;
      expect(homeRows.filter(row => spam.test([row[4], row[5]].join(' '))).map(row => String(row[5] || row[4])).slice(0, 10)).toEqual([]);
    });

    it('lists each phone number once per kind in each area', () => {
      const folders = [path.join(root, 'tiles'), ...(index.areas ?? []).map(area => path.join(root, area.id, 'tiles'))];
      const repeated: string[] = [];
      for (const folder of folders) {
        const seen = new Set<string>();
        for (const row of readTiles(folder).filter(item => HOME.includes(String(item[1])))) {
          const key = row[1] + '|' + String(row[6]).replace(/\D/g, '');
          if (seen.has(key)) repeated.push(key);
          seen.add(key);
        }
      }
      expect(repeated.slice(0, 10)).toEqual([]);
    });

    // A nanny's own name and mobile number do not belong in a public list: only an agency, office or company is kept.
    it('keeps only agencies under nanny and housekeeper agencies: a domestic word and an agency word in the name', () => {
      const domestic = /(^|[^a-zA-Z؀-ۿ])(ال|و|وال|ب|بال|ل|لل)?(nanny|nannies|maid|maids|housekeeper|housekeepers|babysitter|babysitters|مربي[ةه]|مربيات|عمالة منزلية|خادم[ةه]|شغال[ةه]|شغالات|جليس[ةه]|جليسات)([^a-zA-Z؀-ۿ]|$)/i;
      const agency = /(^|[^a-zA-Z؀-ۿ])(ال)?(agency|agencies|office|offices|company|companies|center|centre|centers|centres|مكتب|مكاتب|شرك[ةه]|شركات|مركز|مراكز)([^a-zA-Z؀-ۿ]|$)/i;
      const wrong = homeRows.filter(row => row[1] === 'domestic').filter(row => { const names = [row[4], row[5]].join(' | '); return !(domestic.test(names) && agency.test(names)); });
      expect(wrong.map(row => String(row[5] || row[4]))).toEqual([]);
    });
  });

  describe('the cities beside Greater Cairo', () => {
    const areas = index.areas ?? [];
    const rowsIn = (id: string, file: string) => JSON.parse(fs.readFileSync(path.join(root, id, 'tiles', file), 'utf8')) as unknown[][];

    it('lists Alexandria, Hurghada and Sharm el-Sheikh, each with places', () => {
      expect(areas.map(area => area.id)).toEqual(['alexandria', 'hurghada', 'sharm']);
      for (const area of areas) expect(area.places).toBeGreaterThan(100);
      expect(areas.find(area => area.id === 'alexandria')!.places).toBeGreaterThan(4000);
    });

    it('has a folder per city whose tiles and counts match the index, and no city box overlaps Greater Cairo or another city', () => {
      const boxes = [index.bounds, ...areas.map(area => area.bounds)];
      for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(a.south <= b.north && a.north >= b.south && a.west <= b.east && a.east >= b.west).toBe(false);
      for (const area of areas) {
        expect(area.id).toMatch(/^[a-z][a-z-]*$/);
        const cityFiles = fs.readdirSync(path.join(root, area.id, 'tiles'));
        expect(cityFiles).toHaveLength(area.tiles);
        let total = 0;
        const counts: Record<string, number> = {};
        for (const file of cityFiles) for (const row of rowsIn(area.id, file)) { total += 1; counts[row[1] as string] = (counts[row[1] as string] ?? 0) + 1; }
        expect(total).toBe(area.places);
        expect(counts).toEqual(area.counts);
      }
    });

    it('holds only valid rows, each inside its city and in the tile it is stored in, with no place repeated anywhere', () => {
      const ids = new Set<string>(files.flatMap(rowsOf).map(row => String(row[0])));
      const kinds = new Set<string>(PLACE_KINDS);
      const problems: string[] = [];
      for (const area of areas) {
        for (const file of fs.readdirSync(path.join(root, area.id, 'tiles'))) {
          const [x, y] = file.replace('.json', '').split('_').map(Number);
          const rows = rowsIn(area.id, file);
          if (parseTile(rows).length !== rows.length) problems.push(area.id + '/' + file + ': a row the app would drop');
          for (const row of rows) {
            const [id, kind, lat, lng, en, ar, phone] = row as [string, string, number, number, string, string, string];
            if (!kinds.has(kind)) problems.push(id + ': unknown kind ' + kind);
            if (!en && !ar) problems.push(id + ': no name');
            if (!/^[+\d\s()-]*$/.test(String(phone))) problems.push(id + ': contact is not a phone number');
            if (!(lat >= area.bounds.south && lat < area.bounds.north && lng >= area.bounds.west && lng < area.bounds.east)) problems.push(id + ': outside ' + area.id);
            if (Math.floor((lng - area.bounds.west) / index.cell) !== x || Math.floor((lat - area.bounds.south) / index.cell) !== y) problems.push(id + ': in the wrong tile ' + area.id + '/' + file);
            if (ids.has(id)) problems.push(id + ': repeated');
            ids.add(id);
          }
        }
      }
      expect(problems.slice(0, 20)).toEqual([]);
    });
  });
});
