import { isAudience, type Audience } from '@/lib/audience/audience';
import { catalog } from '@/lib/procedures/catalog';
import type { Procedure } from '@/lib/procedures/types';
import { buildKnowledge } from '@/lib/sources/knowledge';
import { answerLanguage } from './answer-language';
import { buildContext } from './context';
import { answerQuestion, ModelUnavailable, type Complete } from './answer';
import type { AgentTrace, Turn } from './loop';

/** At most `limit` calls per `windowMs` for each caller. Kept in memory: it slows abuse, it is not a security boundary. */
export function createLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return (key: string): boolean => {
    const t = now();
    const recent = (hits.get(key) ?? []).filter(time => t - time < windowMs);
    if (recent.length >= limit) { hits.set(key, recent); return false; }
    recent.push(t);
    hits.set(key, recent);
    if (hits.size > 5000) for (const [k, times] of hits) if (times.every(time => t - time >= windowMs)) hits.delete(k);
    return true;
  };
}

export type HandlerDeps = {
  complete?: Complete;
  /** A cheap model that picks which services a question is about, by meaning. It does not use up the free AI question: only the answer does. */
  route?: Complete;
  /** Told which services the router picked. Set only when the pick log is switched on. */
  onRoute?: (ids: string[], listed: boolean) => void;
  /** The agent: a model that opens services itself before answering. Uses the same free AI question as the answer, once. */
  agent?: Turn;
  /** Told what the agent opened and how it ended. Set only when the log is switched on. */
  onAgentTrace?: (trace: AgentTrace) => void;
  /** False switches the AI summary off: the reviewed passages are shown as written and the model is never called. */
  enabled?: boolean;
  allow: (key: string) => boolean | Promise<boolean>;
  /** Asked only when the model is about to be called. 'limit' means today's free AI question is used: the checked passages are shown instead. */
  access?: (request: Request) => Promise<'plus' | 'free' | 'credit' | 'limit'>;
  /** How many AI questions a day a free account gets, told to someone whose free questions are used. */
  accountPerDay?: number;
  catalog?: Procedure[];
  now?: () => Date;
};

const BODY_MAX = 8192;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const money = (amount: number, language: 'en' | 'ar') => new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(amount);

/** The agent's HTTP endpoint. The question is never logged or stored. */
export async function handleAgentRequest(request: Request, deps: HandlerDeps): Promise<Response> {
  const caller = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!(await deps.allow(caller))) return json({ error: 'rate-limited' }, 429);

  let text: string;
  try { text = await request.text(); } catch { return json({ error: 'bad-request' }, 400); }
  if (text.length > BODY_MAX) return json({ error: 'too-large' }, 413);

  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad-request' }, 400); }
  const { question, language, audience, previous, progress } = (body ?? {}) as Record<string, unknown>;
  if (typeof question !== 'string' || (language !== 'en' && language !== 'ar')) return json({ error: 'bad-request' }, 400);
  if (audience !== null && audience !== undefined && !isAudience(audience)) return json({ error: 'bad-request' }, 400);

  const procedures = deps.catalog ?? catalog;
  // The free question for the day is used only if the model really is asked, not by a question that is refused first.
  // Asked once for the whole question: the agent and, if it cannot finish, the one-step answer share one use.
  let decision: ReturnType<NonNullable<HandlerDeps['access']>> | undefined;
  let limited = false;
  const mayCall = async () => {
    if (!deps.access) return;
    if ((await (decision ??= deps.access(request))) === 'limit') { limited = true; throw new ModelUnavailable('free AI question used'); }
  };
  const on = deps.enabled !== false;
  const complete: Complete | undefined = !on || !deps.complete ? undefined : async prompt => {
    await mayCall();
    return deps.complete!(prompt);
  };
  const agent: Turn | undefined = !on || !deps.agent ? undefined : async turn => {
    await mayCall();
    return deps.agent!(turn);
  };
  const answer = await answerQuestion({
    question,
    // A question written in Arabic letters is answered in Arabic, whatever language the app is showing.
    language: answerLanguage(question, language),
    // The previous question and the steps marked done let a follow-up carry on where the person stopped.
    context: buildContext({ previous, progress }, procedures),
    audience: (audience ?? null) as Audience | null,
    knowledge: buildKnowledge(procedures, deps.now?.() ?? new Date(), money),
    catalog: procedures,
    complete,
    route: complete && deps.route,
    onRoute: deps.onRoute,
    agent,
    onAgentTrace: deps.onAgentTrace,
  });
  // Someone whose free questions are used is told so, with what is checked, never that nothing is known: the
  // keywords alone may miss what the AI would have found.
  const perDay = deps.accountPerDay === undefined ? {} : { perDay: deps.accountPerDay };
  if (limited && answer.kind === 'not-covered') return json({ kind: 'sources-only', reason: 'free-limit', citations: [], passages: [], ...perDay });
  return json(limited && answer.kind === 'sources-only' ? { ...answer, reason: 'free-limit', ...perDay } : answer);
}
