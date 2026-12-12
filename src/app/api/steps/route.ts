import { rateLimiterFromEnv } from '@/lib/http/rate-limit';
import { plusCheckFromEnv } from '@/lib/plus/access';
import { handleStepsRequest } from '@/lib/steps/handler';

// 60 services a minute for each caller. No daily cap: a call costs nothing, and one shared by all would let anyone shut members out.
const allow = rateLimiterFromEnv('steps', 60, null, '');
const plus = plusCheckFromEnv();

export async function GET(request: Request) {
  return handleStepsRequest(request, { allow, plus });
}
