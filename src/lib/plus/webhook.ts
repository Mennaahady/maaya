import { CURRENCY, PASSES, type PassId } from './passes';
import { verifySignature } from './kashier';

export type Order = { id: string; accountId: string | null; pass: PassId; amountMinor: number; currency: string; status: string };

/** What the webhook needs from the database. The real one talks to Supabase with the service key; tests pass a fake. */
export type WebhookStore = {
  findOrder(id: string): Promise<Order | null>;
  /** True the first time an order is paid, false if it was already (or cannot be). */
  grant(orderId: string, transactionId: string): Promise<boolean>;
  refund(orderId: string): Promise<boolean>;
  /** A payment arrived that did not match the order. Nothing is granted: a person looks. */
  review(orderId: string): Promise<void>;
};

const BODY_MAX = 20_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REQUIRED_SIGNED = ['status', 'amount', 'currency', 'merchantOrderId', 'transactionId'];
const empty = (status: number) => new Response(null, { status });

/**
 * Kashier's message about a payment. Only a message with a valid signature counts, and only the fields it signs
 * are believed. Kashier wants an empty 200 for done, an empty 409 for already done; anything else is sent again.
 */
export async function handleWebhook(request: Request, deps: { store: WebhookStore; keys: string[] }): Promise<Response> {
  let text: string;
  try { text = await request.text(); } catch { return empty(400); }
  if (text.length > BODY_MAX) return empty(413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return empty(400); }

  const { event, data } = (body ?? {}) as { event?: unknown; data?: Record<string, unknown> };
  if (typeof event !== 'string' || !data || typeof data !== 'object') return empty(400);
  if (!verifySignature(data, request.headers.get('x-kashier-signature'), deps.keys)) return empty(401);
  const signed = data.signatureKeys as string[];
  if (!REQUIRED_SIGNED.every(field => signed.includes(field))) return empty(400);

  // Our order number comes back as the merchant order id. Only a field that was signed is believed.
  const orderId = ['merchantOrderId', 'orderReference'].filter(field => signed.includes(field)).map(field => String(data[field])).find(value => UUID.test(value));
  const order = orderId ? await deps.store.findOrder(orderId) : null;
  // Not one of ours (or not found). Saying "done" stops Kashier sending it again.
  if (!order) return empty(200);
  if (data.status !== 'SUCCESS') return empty(200);

  if (event === 'pay') {
    const paidInFull = data.currency === CURRENCY && order.currency === CURRENCY && Math.round(Number(data.amount) * 100) === order.amountMinor && order.amountMinor === PASSES[order.pass].minor;
    if (!paidInFull) { await deps.store.review(order.id); return empty(200); }
    return empty((await deps.store.grant(order.id, String(data.transactionId))) ? 200 : 409);
  }
  if (event === 'refund' || event === 'reversal') return empty((await deps.store.refund(order.id)) ? 200 : 409);
  return empty(200);
}
