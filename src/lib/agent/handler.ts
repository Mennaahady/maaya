import { isAudience, type Audience } from '@/lib/audience/audience';
import { catalog } from '@/lib/procedures/catalog';
import type { Procedure } from '@/lib/procedures/types';
import { buildKnowledge } from '@/lib/sources/knowledge';
import { answerQuestion, type Complete } from './answer';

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
  /** False switches the AI summary off: the reviewed passages are shown as written and the model is never called. */
  enabled?: boolean;
  allow: (key: string) => boolean | Promise<boolean>;
  catalog?: Procedure[];
  now?: () => Date;
};

const BODY_MAX = 4096;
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
  const { question, language, audience } = (body ?? {}) as Record<string, unknown>;
  if (typeof question !== 'string' || (language !== 'en' && language !== 'ar')) return json({ error: 'bad-request' }, 400);
  if (audience !== null && audience !== undefined && !isAudience(audience)) return json({ error: 'bad-request' }, 400);

  const procedures = deps.catalog ?? catalog;
  const answer = await answerQuestion({
    question,
    language,
    audience: (audience ?? null) as Audience | null,
    knowledge: buildKnowledge(procedures, deps.now?.() ?? new Date(), money),
    catalog: procedures,
    complete: deps.enabled === false ? undefined : deps.complete,
  });
  return json(answer);
}
