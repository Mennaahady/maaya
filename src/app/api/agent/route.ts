import { createAgentTurn, createComplete, createRoute } from '@/ai/providers/anthropic';
import { handleAgentRequest } from '@/ai/handler';
import type { AgentTrace } from '@/ai/loop';
import { preflight, withCors } from '@/infrastructure/http/cors';
import { rateLimiterFromEnv } from '@/infrastructure/http/rate-limit';
import { aiSummaryEnabled } from '@/infrastructure/http/switches';
import { freeFullAnswerFromEnv, freePerDay, modelAccessFromEnv, plusCheckFromEnv, settleFromEnv, spendCreditFromEnv } from '@/features/plus/access';
import { stepsLocked } from '@/features/plus/lock';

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
// AI_FREE_SIGNED_OUT_PER_DAY (default 1) free questions a day without an account, AI_FREE_PER_DAY (default 1) with
// one, and no limit with Plus.
const access = modelAccessFromEnv();
const settle = settleFromEnv();
const perDay = freePerDay();
const accountPerDay = perDay === 'unlimited' ? undefined : perDay;
// With STEPS_NEED_PLUS=1 the website gives one full answer a day, and further ones with Plus or a story credit.
const lock = stepsLocked() ? { plus: plusCheckFromEnv(), spendCredit: spendCreditFromEnv(), freeToday: freeFullAnswerFromEnv() } : undefined;

export async function POST(request: Request) {
  return withCors(await handleAgentRequest(request, { complete: createComplete(), route: createRoute(), agent: createAgentTurn(), onRoute, onAgentTrace, allow, enabled: aiSummaryEnabled(), direct: process.env.MAAYA_DIRECT_ANSWERS !== '0', access, settle, accountPerDay, lock }), request);
}

/** The store apps call this from another origin, so the browser asks first. */
export function OPTIONS(request: Request) {
  return preflight(request);
}
