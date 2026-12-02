import { distanceMeters } from './geo';
import { PLACE_KINDS, type Bbox, type Place, type PlaceKind } from './types';

/**
 * The place directory for Greater Cairo: schools, clinics, pharmacies, mechanics, plumbers and more, from the
 * Overture Maps Places dataset (open data). It is built by scripts/build-places.py into small tiles under
 * public/places/ and loaded here on demand, from this site, so a search needs no outside server and the store
 * apps carry it for offline use. Outside its box there is nothing, and the caller says so.
 */
export type DirectoryIndex = {
  release: string;
  builtOn: string;
  source: string;
  license: string;
  cell: number;
  bounds: Bbox;
  tiles: number;
  places: number;
  counts: Record<string, number>;
};

export type FetchJson = (url: string, init?: { signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export type DirectoryResult = { places: Place[]; /** False when the box is outside the area the directory covers. */ covered: boolean; release?: string };

const BASE = '/places';
const KINDS = new Set<string>(PLACE_KINDS);

const intersects = (a: Bbox, b: Bbox) => a.south <= b.north && a.north >= b.south && a.west <= b.east && a.east >= b.west;

/** The tiles that cover a box, clipped to the area the directory covers. */
export function tilesFor(box: Bbox, index: Pick<DirectoryIndex, 'cell' | 'bounds'>): { x: number; y: number }[] {
  const { cell, bounds } = index;
  if (!intersects(box, bounds)) return [];
  const west = Math.max(box.west, bounds.west);
  const east = Math.min(box.east, bounds.east - 1e-9);
  const south = Math.max(box.south, bounds.south);
  const north = Math.min(box.north, bounds.north - 1e-9);
  const tiles: { x: number; y: number }[] = [];
  for (let x = Math.floor((west - bounds.west) / cell); x <= Math.floor((east - bounds.west) / cell); x += 1) {
    for (let y = Math.floor((south - bounds.south) / cell); y <= Math.floor((north - bounds.south) / cell); y += 1) tiles.push({ x, y });
  }
  return tiles;
}

/** Turn one tile into places. A row that is not shaped as expected is dropped, never guessed at. */
export function parseTile(raw: unknown): Place[] {
  if (!Array.isArray(raw)) return [];
  const places: Place[] = [];
  for (const row of raw) {
    if (!Array.isArray(row) || row.length < 8) continue;
    const [id, kind, lat, lng, nameEn, nameAr, phone, confidence] = row as unknown[];
    if (typeof id !== 'string' || typeof kind !== 'string' || !KINDS.has(kind) || typeof lat !== 'number' || typeof lng !== 'number') continue;
    const en = typeof nameEn === 'string' ? nameEn : '';
    const ar = typeof nameAr === 'string' ? nameAr : '';
    if (!en && !ar) continue;
    places.push({
      id: `dir-${id}`,
      kind: kind as PlaceKind,
      nameEn: en || undefined,
      nameAr: ar || undefined,
      lat,
      lng,
      source: 'directory',
      phone: typeof phone === 'string' && phone ? phone : undefined,
      confidence: typeof confidence === 'number' ? confidence : undefined,
    });
  }
  return places;
}

let indexPromise: Promise<DirectoryIndex | null> | null = null;
const tileCache = new Map<string, Promise<Place[]>>();

/** Forget what was loaded. For tests. */
export function resetDirectoryCache() { indexPromise = null; tileCache.clear(); }

const validIndex = (raw: unknown): raw is DirectoryIndex => {
  const value = raw as Partial<DirectoryIndex> | null;
  return Boolean(value && typeof value.cell === 'number' && value.cell > 0 && value.bounds && typeof value.bounds.south === 'number' && typeof value.bounds.west === 'number' && typeof value.bounds.north === 'number' && typeof value.bounds.east === 'number');
};

async function loadIndex(fetchImpl: FetchJson, signal?: AbortSignal): Promise<DirectoryIndex | null> {
  indexPromise ??= fetchImpl(`${BASE}/index.json`, { signal })
    .then(async response => {
      if (!response.ok) throw new Error(`Directory index responded ${response.status}`);
      const raw = await response.json();
      return validIndex(raw) ? raw : null;
    })
    .catch(error => { indexPromise = null; throw error; });
  return indexPromise;
}

function loadTile(x: number, y: number, fetchImpl: FetchJson, signal?: AbortSignal): Promise<Place[]> {
  const key = `${x}_${y}`;
  const cached = tileCache.get(key);
  if (cached) return cached;
  const promise = fetchImpl(`${BASE}/tiles/${key}.json`, { signal })
    .then(async response => {
      // A tile that does not exist is an empty square on the map, not a failure.
      if (response.status === 404) return [];
      if (!response.ok) throw new Error(`Directory tile responded ${response.status}`);
      return parseTile(await response.json());
    })
    .catch(error => { tileCache.delete(key); throw error; });
  tileCache.set(key, promise);
  return promise;
}

/** Places of the chosen kinds inside a box. Throws when the directory cannot be loaded; says `covered: false` outside its area. */
export async function fetchDirectory(box: Bbox, kinds: PlaceKind[], fetchImpl: FetchJson = fetch as unknown as FetchJson, signal?: AbortSignal): Promise<DirectoryResult> {
  if (kinds.length === 0) return { places: [], covered: true };
  const index = await loadIndex(fetchImpl, signal);
  if (!index) throw new Error('The place directory index is not in the expected shape');
  const tiles = tilesFor(box, index);
  if (tiles.length === 0) return { places: [], covered: false, release: index.release };
  const loaded = await Promise.all(tiles.map(tile => loadTile(tile.x, tile.y, fetchImpl, signal)));
  const wanted = new Set<PlaceKind>(kinds);
  const inBox = loaded.flat().filter(place => wanted.has(place.kind) && place.lat >= box.south && place.lat <= box.north && place.lng >= box.west && place.lng <= box.east);
  // A place is listed once even if two tiles somehow both carry it.
  const places = [...new Map(inBox.map(place => [place.id, place])).values()];
  return { places, covered: true, release: index.release };
}

/** How close two listings of the same kind must be to count as one place. */
export const SAME_PLACE_METERS = 40;

/**
 * The directory places, then the OpenStreetMap ones that are not the same place. Two listings of the same kind
 * within 40 m are taken as one, and the directory's is kept, because it has the phone number.
 */
export function mergePlaces(directory: Place[], other: Place[]): Place[] {
  const kept = [...directory];
  for (const place of other) {
    const duplicate = directory.some(known => known.kind === place.kind && Math.abs(known.lat - place.lat) < 0.0006 && Math.abs(known.lng - place.lng) < 0.0006 && distanceMeters(known, place) < SAME_PLACE_METERS);
    if (!duplicate) kept.push(place);
  }
  return kept;
}
