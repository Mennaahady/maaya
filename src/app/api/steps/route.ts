import { rateLimiterFromEnv } from '@/lib/http/rate-limit';
import { plusCheckFromEnv } from '@/lib/plus/access';
import { handleStepsRequest } from '@/lib/steps/handler';

// 60 services a minute for each caller, and STEPS_DAILY_LIMIT (default 5000) a day in all.
const allow = rateLimiterFromEnv('steps', 60, 5000, 'STEPS_DAILY_LIMIT');
const plus = plusCheckFromEnv();

export async function GET(request: Request) {
  return handleStepsRequest(request, { allow, plus });
}
