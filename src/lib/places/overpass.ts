import type { Bbox, Place, PlaceKind } from './types';

export const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
/** Public Overpass servers, tried in order. They are shared and volunteer-run, so any one can be busy. */
export const OVERPASS_URLS = [OVERPASS_URL, 'https://overpass.private.coffee/api/interpreter'];
/** How long one server gets before the next is tried. */
export const ATTEMPT_TIMEOUT_MS = 12_000;

const FAWRY = 'fawry|فوري|فورى';

/** Overpass filters per kind. Tags come from OpenStreetMap, which anyone can edit, so results are not checked by us. */
const FILTERS: Record<PlaceKind, string[]> = {
  fawry: [`["name"~"${FAWRY}",i]`, `["operator"~"${FAWRY}",i]`, `["brand"~"${FAWRY}",i]`],
  copy: ['["shop"="copyshop"]', '["shop"="photo"]'],
  bank: ['["amenity"="atm"]', '["amenity"="bank"]'],
  office: ['["office"="government"]', '["amenity"~"^(townhall|courthouse|public_service)$"]'],
  supermarket: ['["shop"="supermarket"]'],
};

/** The Overpass query for a box and the kinds wanted. Returns an empty string when no kind is chosen. */
export function buildQuery(bbox: Bbox, kinds: PlaceKind[]): string {
  if (kinds.length === 0) return '';
  const box = `${bbox.south.toFixed(5)},${bbox.west.toFixed(5)},${bbox.north.toFixed(5)},${bbox.east.toFixed(5)}`;
  const lines = kinds.flatMap(kind => FILTERS[kind].map(filter => `  nwr${filter}(${box});`));
  return `[out:json][timeout:20];\n(\n${lines.join('\n')}\n);\nout center 150;`;
}

type Tags = Record<string, string>;
type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Tags };

const fawryPattern = new RegExp(FAWRY, 'i');

/** Decide which kind a result is. Fawry wins over bank, because many Fawry points are inside banks and shops. */
export function classify(tags: Tags): PlaceKind | null {
  if (fawryPattern.test(tags.name ?? '') || fawryPattern.test(tags.operator ?? '') || fawryPattern.test(tags.brand ?? '')) return 'fawry';
  if (tags.amenity === 'atm' || tags.amenity === 'bank') return 'bank';
  if (tags.shop === 'supermarket') return 'supermarket';
  if (tags.shop === 'copyshop' || tags.shop === 'photo') return 'copy';
  if (tags.office === 'government' || ['townhall', 'courthouse', 'public_service'].includes(tags.amenity ?? '')) return 'office';
  return null;
}

/** Turn an Overpass response into places. Unknown shapes, missing coordinates and unclassifiable items are dropped. */
export function parseElements(response: unknown): Place[] {
  const elements = (response as { elements?: Element[] } | null)?.elements;
  if (!Array.isArray(elements)) return [];
  const places: Place[] = [];
  const seen = new Set<string>();
  for (const element of elements) {
    const lat = element.lat ?? element.center?.lat;
    const lng = element.lon ?? element.center?.lon;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;
    const kind = classify(element.tags ?? {});
    if (!kind) continue;
    const id = `osm-${element.type}-${element.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const tags = element.tags ?? {};
    places.push({ id, kind, nameEn: tags['name:en'] ?? (tags.name && /[A-Za-z]/.test(tags.name) ? tags.name : undefined), nameAr: tags['name:ar'] ?? (tags.name && /[؀-ۿ]/.test(tags.name) ? tags.name : undefined), lat, lng, source: 'osm' });
  }
  return places;
}

export type FetchLike = (input: string, init?: { method?: string; body?: string; signal?: AbortSignal; headers?: Record<string, string> }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** Ask Overpass for places in a box. Tries each server in turn. Throws when all fail, or when `signal` aborts. */
export async function fetchPlaces(bbox: Bbox, kinds: PlaceKind[], fetchImpl: FetchLike = fetch as unknown as FetchLike, signal?: AbortSignal, urls: string[] = OVERPASS_URLS, timeoutMs: number = ATTEMPT_TIMEOUT_MS): Promise<Place[]> {
  const query = buildQuery(bbox, kinds);
  if (!query) return [];
  let failure: unknown = new Error('No Overpass server');
  for (const url of urls) {
    if (signal?.aborted) throw new Error('Search cancelled');
    const attempt = new AbortController();
    const stop = () => attempt.abort();
    signal?.addEventListener('abort', stop);
    const timer = setTimeout(stop, timeoutMs);
    try {
      const response = await fetchImpl(url, { method: 'POST', body: `data=${encodeURIComponent(query)}`, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: attempt.signal });
      if (!response.ok) throw new Error(`Overpass responded ${response.status}`);
      return parseElements(await response.json());
    } catch (error) {
      failure = error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', stop);
    }
  }
  throw failure;
}
