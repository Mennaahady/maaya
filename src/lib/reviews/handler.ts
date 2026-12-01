import { isValidPoint } from '@/lib/places/geo';
import { fetchLicensedRating, type LicensedRating, type PlacesFetch } from './licensed';

export type RatingResponse = { kind: 'rating'; rating: LicensedRating } | { kind: 'none' } | { kind: 'unavailable' };

export type RatingDeps = { apiKey?: string; allow: (key: string) => boolean | Promise<boolean>; fetchImpl?: PlacesFetch; now?: () => Date };

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Looks up one place's licensed rating when the person asks. Nothing is logged or stored. */
export async function handleRatingRequest(request: Request, deps: RatingDeps): Promise<Response> {
  const caller = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!(await deps.allow(caller))) return json({ error: 'rate-limited' }, 429);

  let body: unknown;
  try { body = JSON.parse(await request.text()); } catch { return json({ error: 'bad-request' }, 400); }
  const { name, lat, lng } = (body ?? {}) as Record<string, unknown>;
  if (typeof name !== 'string' || !name.trim() || name.length > 120 || typeof lat !== 'number' || typeof lng !== 'number' || !isValidPoint({ lat, lng })) return json({ error: 'bad-request' }, 400);

  if (!deps.apiKey) return json({ kind: 'unavailable' } satisfies RatingResponse);
  try {
    const rating = await fetchLicensedRating({ name: name.trim(), lat, lng }, deps.apiKey, deps.fetchImpl, deps.now?.());
    return json((rating ? { kind: 'rating', rating } : { kind: 'none' }) satisfies RatingResponse);
  } catch {
    return json({ kind: 'unavailable' } satisfies RatingResponse);
  }
}
