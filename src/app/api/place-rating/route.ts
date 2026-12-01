import { preflight, withCors } from '@/lib/http/cors';
import { rateLimiterFromEnv } from '@/lib/http/rate-limit';
import { placeRatingsEnabled } from '@/lib/http/switches';
import { handleRatingRequest } from '@/lib/reviews/handler';

// 20 lookups a minute for each caller, and RATINGS_DAILY_LIMIT (default 2000) a day in all, shared across servers.
const allow = rateLimiterFromEnv('place-rating', 20, 2000, 'RATINGS_DAILY_LIMIT');

export async function POST(request: Request) {
  // With the switch off the key is withheld, so the reply is "unavailable" and Google is never called.
  const apiKey = placeRatingsEnabled() ? process.env.GOOGLE_PLACES_API_KEY : undefined;
  return withCors(await handleRatingRequest(request, { apiKey, allow }), request);
}

/** The store apps call this from another origin, so the browser asks first. */
export function OPTIONS(request: Request) {
  return preflight(request);
}
