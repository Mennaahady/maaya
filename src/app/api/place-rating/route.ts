import { createLimiter } from '@/lib/agent/handler';
import { handleRatingRequest } from '@/lib/reviews/handler';

const allow = createLimiter(20, 60_000);

export async function POST(request: Request) {
  return handleRatingRequest(request, { apiKey: process.env.GOOGLE_PLACES_API_KEY, allow });
}
