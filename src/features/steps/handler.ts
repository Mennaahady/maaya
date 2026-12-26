import type { PlusState } from '@/features/plus/access';
import { catalog } from '@/knowledge/procedures/catalog';
import { evaluate } from '@/knowledge/procedures/evaluate';
import type { Procedure } from '@/knowledge/procedures/types';

export type { PlusState };

export type StepsDeps = {
  allow: (key: string) => boolean | Promise<boolean>;
  plus: (token: string) => Promise<PlusState>;
  catalog?: Procedure[];
  now?: () => Date;
};

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** GET /api/steps?id= : one service in full, for a signed-in person whose Plus is active. Nobody else gets any of it. */
export async function handleStepsRequest(request: Request, deps: StepsDeps): Promise<Response> {
  const caller = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!(await deps.allow(caller))) return json({ error: 'rate-limited' }, 429);

  const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
  const plus = token ? await deps.plus(token) : 'signed-out';
  if (plus === 'signed-out') return json({ error: 'sign-in' }, 401);
  if (plus === 'none') return json({ error: 'no-plus' }, 403);
  if (plus === 'unknown') return json({ error: 'unavailable' }, 503);

  const id = new URL(request.url).searchParams.get('id') ?? '';
  const procedure = (deps.catalog ?? catalog).find(item => item.id === id);
  if (!procedure) return json({ error: 'not-found' }, 404);
  // The same rule as the screens: overdue sources give no steps to anyone.
  const answers = Object.fromEntries(procedure.questions.map(question => [question.id, true]));
  if (evaluate(procedure, answers, deps.now?.() ?? new Date()).status !== 'supported') return json({ error: 'stale' }, 409);
  return json({ procedure });
}
