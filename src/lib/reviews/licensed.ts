import { distanceMeters, isValidPoint } from '@/lib/places/geo';
import type { LatLng } from '@/lib/places/types';
import { normalize } from '@/lib/sources/retrieve';

/**
 * A rating from a licensed provider. It is shown with the provider's name and a link, fetched live when
 * the person asks, never stored, and never combined with ratings from people.
 */
export type LicensedRating = { provider: 'google'; name: string; rating: number; count: number; url: string; fetchedAt: string };

export const PLACES_URL = 'https://places.googleapis.com/v1/places:searchText';
/** A result farther than this from the place on our map is not treated as the same place. */
export const MATCH_RADIUS_M = 150;

type Result = { displayName?: { text?: string }; rating?: number; userRatingCount?: number; googleMapsUri?: string; location?: { latitude?: number; longitude?: number } };

const words = (text: string) => normalize(text).split(/[^a-z0-9؀-ۿ]+/).filter(word => word.length >= 3);

/**
 * Pick the provider result that is the same place as ours: close by AND sharing a word of the name.
 * Both must hold, because a rating for the wrong place is worse than none. Null when nothing fits.
 */
export function matchLicensed(response: unknown, target: { name: string } & LatLng, now: Date = new Date()): LicensedRating | null {
  const places = (response as { places?: Result[] } | null)?.places;
  if (!Array.isArray(places)) return null;
  const wanted = new Set(words(target.name));
  if (wanted.size === 0) return null;

  const candidates = places.flatMap(place => {
    const point = { lat: place.location?.latitude ?? Number.NaN, lng: place.location?.longitude ?? Number.NaN };
    const name = place.displayName?.text ?? '';
    if (!isValidPoint(point) || typeof place.rating !== 'number' || !Number.isFinite(place.rating) || place.rating < 1 || place.rating > 5) return [];
    if (!Number.isInteger(place.userRatingCount) || (place.userRatingCount as number) < 1) return [];
    if (typeof place.googleMapsUri !== 'string' || !place.googleMapsUri.startsWith('https://')) return [];
    const meters = distanceMeters(target, point);
    if (meters > MATCH_RADIUS_M || !words(name).some(word => wanted.has(word))) return [];
    return [{ meters, rating: { provider: 'google' as const, name, rating: place.rating, count: place.userRatingCount as number, url: place.googleMapsUri, fetchedAt: now.toISOString() } }];
  });
  candidates.sort((a, b) => a.meters - b.meters);
  return candidates[0]?.rating ?? null;
}

export type PlacesFetch = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** Ask the provider for places with this name near the point. Throws on a network error or a non-OK status. */
export async function fetchLicensedRating(target: { name: string } & LatLng, apiKey: string, fetchImpl: PlacesFetch = fetch as unknown as PlacesFetch, now: Date = new Date(), signal?: AbortSignal): Promise<LicensedRating | null> {
  const response = await fetchImpl(PLACES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': 'places.displayName,places.rating,places.userRatingCount,places.googleMapsUri,places.location' },
    body: JSON.stringify({ textQuery: target.name, maxResultCount: 5, locationBias: { circle: { center: { latitude: target.lat, longitude: target.lng }, radius: MATCH_RADIUS_M } } }),
    signal,
  });
  if (!response.ok) throw new Error(`Places responded ${response.status}`);
  return matchLicensed(await response.json(), target, now);
}
