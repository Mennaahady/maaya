import type { Allow } from '@/infrastructure/http/rate-limit';
import { isPass, type PassId } from './passes';

export type CheckoutDeps = {
  /** False until the payment keys and the database key are all set: the route then says it is not available. */
  enabled: boolean;
  allow: Allow;
  /** The account a sign-in token belongs to, or null if it is not valid. */
  accountOf(token: string): Promise<string | null>;
  createOrder(accountId: string, pass: PassId): Promise<string | null>;
  createSession(input: { orderId: string; pass: PassId; language: 'en' | 'ar'; accountId: string }): Promise<string | null>;
};

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Starts a purchase for the signed-in person and says where to send them to pay. Nothing is granted here: only the webhook grants. */
export async function handleCheckout(request: Request, deps: CheckoutDeps): Promise<Response> {
  if (!deps.enabled) return json({ error: 'unavailable' }, 503);
  const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return json({ error: 'sign-in' }, 401);
  if (!(await deps.allow(request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'))) return json({ error: 'rate-limited' }, 429);

  let body: unknown;
  try { body = await request.json(); } catch { return json({ error: 'bad-request' }, 400); }
  const { pass, language } = (body ?? {}) as Record<string, unknown>;
  if (!isPass(pass) || (language !== 'en' && language !== 'ar')) return json({ error: 'bad-request' }, 400);

  const accountId = await deps.accountOf(token);
  if (!accountId) return json({ error: 'sign-in' }, 401);
  const orderId = await deps.createOrder(accountId, pass);
  const url = orderId ? await deps.createSession({ orderId, pass, language, accountId }) : null;
  return url ? json({ url }) : json({ error: 'unavailable' }, 502);
}
