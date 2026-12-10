import { createAgentTurn, createComplete, createRoute } from '@/lib/agent/anthropic';
import { handleAgentRequest } from '@/lib/agent/handler';
import type { AgentTrace } from '@/lib/agent/loop';
import { preflight, withCors } from '@/lib/http/cors';
import { rateLimiterFromEnv } from '@/lib/http/rate-limit';
import { aiSummaryEnabled } from '@/lib/http/switches';
import { modelAccessFromEnv } from '@/lib/plus/access';

// 10 questions a minute for each caller, and AI_DAILY_LIMIT (default 2000) a day in all, shared across servers.
const allow = rateLimiterFromEnv('agent', 10, 2000, 'AI_DAILY_LIMIT');
// MAAYA_ROUTER_LOG=1 writes which services the router picked, as ids only, to the server log. It is off by
// default so that nothing about a question is kept. Switch it on briefly to see how the router is choosing.
const onRoute = process.env.MAAYA_ROUTER_LOG === '1'
  ? (ids: string[], listed: boolean) => console.log(`[agent] router picked: ${ids.length ? ids.join(',') : 'none'} (list in reply: ${listed ? 'yes' : 'no'})`)
  : undefined;
// The same switch logs what the agent did: the service ids it opened, how many searches and turns, and how it ended.
const onAgentTrace = process.env.MAAYA_ROUTER_LOG === '1'
  ? (trace: AgentTrace) => console.log(`[agent] loop opened: ${trace.opened.join(',') || 'none'}; searches ${trace.searches}; turns ${trace.turns}; ended ${trace.outcome}`)
  : undefined;
// Each person's free AI question for the day, and Plus for those who have it (AI_FREE_PER_DAY, default 1).
const access = modelAccessFromEnv();

export async function POST(request: Request) {
  return withCors(await handleAgentRequest(request, { complete: createComplete(), route: createRoute(), agent: createAgentTurn(), onRoute, onAgentTrace, allow, enabled: aiSummaryEnabled(), access }), request);
}

/** The store apps call this from another origin, so the browser asks first. */
export function OPTIONS(request: Request) {
  return preflight(request);
}
