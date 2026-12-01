import { createComplete } from '@/lib/agent/anthropic';
import { handleAgentRequest } from '@/lib/agent/handler';
import { preflight, withCors } from '@/lib/http/cors';
import { rateLimiterFromEnv } from '@/lib/http/rate-limit';
import { aiSummaryEnabled } from '@/lib/http/switches';

// 10 questions a minute for each caller, and AI_DAILY_LIMIT (default 2000) a day in all, shared across servers.
const allow = rateLimiterFromEnv('agent', 10, 2000, 'AI_DAILY_LIMIT');

export async function POST(request: Request) {
  return withCors(await handleAgentRequest(request, { complete: createComplete(), allow, enabled: aiSummaryEnabled() }), request);
}

/** The store apps call this from another origin, so the browser asks first. */
export function OPTIONS(request: Request) {
  return preflight(request);
}
