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
  bank: ['["amenity"="atm"]', '["amenity"="bank"]'],
  office: ['["office"="government"]', '["amenity"~"^(townhall|courthouse|public_service)$"]'],
  post: ['["amenity"="post_office"]'],
  police: ['["amenity"="police"]'],
  supermarket: ['["shop"="supermarket"]'],
  kiosk: ['["shop"~"^(kiosk|convenience)$"]'],
  bakery: ['["shop"="bakery"]'],
  pharmacy: ['["amenity"="pharmacy"]'],
  copy: ['["shop"="copyshop"]', '["shop"="photo"]'],
  hardware: ['["shop"~"^(hardware|doityourself)$"]'],
  school: ['["amenity"="school"]'],
  nursery: ['["amenity"="kindergarten"]', '["amenity"="childcare"]'],
  university: ['["amenity"~"^(university|college)$"]'],
  hospital: ['["amenity"="hospital"]'],
  clinic: ['["amenity"~"^(clinic|doctors|dentist)$"]', '["healthcare"~"^(clinic|doctor|dentist)$"]'],
  plumber: ['["craft"="plumber"]', '["shop"="plumbing"]'],
  electrician: ['["craft"="electrician"]', '["shop"="electrical"]'],
  carpenter: ['["craft"="carpenter"]'],
  hvac: ['["craft"="hvac"]'],
  mechanic: ['["shop"~"^(car_repair|tyres|motorcycle_repair)$"]', '["craft"="car_repair"]'],
  fuel: ['["amenity"="fuel"]'],
  painter: ['["craft"="painter"]'],
  locksmith: ['["craft"="locksmith"]', '["shop"="locksmith"]'],
  mover: ['["office"="moving_company"]'],
  laundry: ['["shop"~"^(laundry|dry_cleaning)$"]'],
  // OpenStreetMap has no common tag for these: they come from the built-in directory only.
  cleaning: [],
  domestic: [],
  pest: [],
};

/** The Overpass query for a box and the kinds wanted. Returns an empty string when no kind is chosen, or none of them can be asked for here. */
export function buildQuery(bbox: Bbox, kinds: PlaceKind[]): string {
  if (kinds.length === 0) return '';
  const box = `${bbox.south.toFixed(5)},${bbox.west.toFixed(5)},${bbox.north.toFixed(5)},${bbox.east.toFixed(5)}`;
  const lines = kinds.flatMap(kind => FILTERS[kind].map(filter => `  nwr${filter}(${box});`));
  if (lines.length === 0) return '';
  return `[out:json][timeout:20];\n(\n${lines.join('\n')}\n);\nout center 300;`;
}

type Tags = Record<string, string>;
type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Tags };

const fawryPattern = new RegExp(FAWRY, 'i');

/** Decide which kind a result is. Fawry wins over bank, because many Fawry points are inside banks and shops. */
export function classify(tags: Tags): PlaceKind | null {
  if (fawryPattern.test(tags.name ?? '') || fawryPattern.test(tags.operator ?? '') || fawryPattern.test(tags.brand ?? '')) return 'fawry';
  const amenity = tags.amenity ?? '';
  const shop = tags.shop ?? '';
  const craft = tags.craft ?? '';
  if (amenity === 'atm' || amenity === 'bank') return 'bank';
  if (tags.office === 'government' || ['townhall', 'courthouse', 'public_service'].includes(amenity)) return 'office';
  if (amenity === 'post_office') return 'post';
  if (amenity === 'police') return 'police';
  if (shop === 'supermarket') return 'supermarket';
  if (shop === 'kiosk' || shop === 'convenience') return 'kiosk';
  if (shop === 'bakery') return 'bakery';
  if (amenity === 'pharmacy') return 'pharmacy';
  if (shop === 'copyshop' || shop === 'photo') return 'copy';
  if (shop === 'hardware' || shop === 'doityourself') return 'hardware';
  if (amenity === 'school') return 'school';
  if (amenity === 'kindergarten' || amenity === 'childcare') return 'nursery';
  if (amenity === 'university' || amenity === 'college') return 'university';
  if (amenity === 'hospital') return 'hospital';
  if (['clinic', 'doctors', 'dentist'].includes(amenity) || ['clinic', 'doctor', 'dentist'].includes(tags.healthcare ?? '')) return 'clinic';
  if (craft === 'plumber' || shop === 'plumbing') return 'plumber';
  if (craft === 'electrician' || shop === 'electrical') return 'electrician';
  if (craft === 'carpenter') return 'carpenter';
  if (craft === 'hvac') return 'hvac';
  if (['car_repair', 'tyres', 'motorcycle_repair'].includes(shop) || craft === 'car_repair') return 'mechanic';
  if (amenity === 'fuel') return 'fuel';
  if (shop === 'laundry' || shop === 'dry_cleaning') return 'laundry';
  if (craft === 'locksmith' || shop === 'locksmith') return 'locksmith';
  if (craft === 'painter') return 'painter';
  if (tags.office === 'moving_company') return 'mover';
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
