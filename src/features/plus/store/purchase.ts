import { timingSafeEqual } from 'node:crypto';
import type { Allow } from '@/infrastructure/http/rate-limit';
import type { PassId } from '../passes';
import { sameAccount, type Store, type StoreCheck } from './products';
import { readAppleNotification } from './apple';
import { readGoogleNotification } from './google';

export type GrantResult = 'granted' | 'already' | 'refunded' | 'other-account' | 'no-account' | 'invalid';

/** What the checks need from the database. The real one calls grant_store_pass and refund_store_pass with the service key; tests pass a fake. */
export type PurchaseStore = {
  grant(input: { store: Store; transactionId: string; accountId: string; productId: string; pass: PassId; token: string | null; test: boolean }): Promise<GrantResult>;
  refund(store: Store, transactionId: string): Promise<boolean>;
};

export type PurchaseDeps = {
  /** False until the database key is set: the route then says it is not available. */
  enabled: boolean;
  allow: Allow;
  /** The account a sign-in token belongs to, or null if it is not valid. */
  accountOf(token: string): Promise<string | null>;
  store: PurchaseStore;
  apple(jws: string): StoreCheck | Promise<StoreCheck>;
  /** Null until the Google service account is set. */
  google: ((productId: string, purchaseToken: string) => Promise<StoreCheck>) | null;
  /** Tells Google the purchase was granted. Best effort. */
  acknowledge?: (productId: string, purchaseToken: string) => Promise<void>;
};

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const BODY_MAX = 25_000;

/**
 * A purchase the app reports. The store is asked, not the app: only what Apple signed or what Google says is believed, and
 * the purchase must have been made for the account that is signed in now. `finish` tells the app it may close the purchase with
 * the store (an answer that will never change); without it the app keeps the purchase and tries again later.
 */
export async function handlePurchase(request: Request, deps: PurchaseDeps): Promise<Response> {
  if (!deps.enabled) return json({ status: 'unavailable', finish: false }, 503);
  const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return json({ status: 'sign-in', finish: false }, 401);
  if (!(await deps.allow(request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'))) return json({ status: 'busy', finish: false }, 429);

  let text: string;
  try { text = await request.text(); } catch { return json({ status: 'invalid', finish: false }, 400); }
  if (text.length > BODY_MAX) return json({ status: 'invalid', finish: false }, 413);
  let body: Record<string, unknown>;
  try { body = (JSON.parse(text) ?? {}) as Record<string, unknown>; } catch { return json({ status: 'invalid', finish: false }, 400); }
  const { store, proof, productId } = body;
  if ((store !== 'apple' && store !== 'google') || typeof proof !== 'string' || !proof) return json({ status: 'invalid', finish: false }, 400);
  if (store === 'google' && typeof productId !== 'string') return json({ status: 'invalid', finish: false }, 400);

  const accountId = await deps.accountOf(token);
  if (!accountId) return json({ status: 'sign-in', finish: false }, 401);

  let check: StoreCheck;
  if (store === 'apple') check = await deps.apple(proof);
  else if (!deps.google) return json({ status: 'unavailable', finish: false }, 503);
  else check = await deps.google(productId as string, proof);

  if (!check.ok) {
    switch (check.reason) {
      case 'pending': return json({ status: 'pending', finish: false }, 202);
      case 'revoked': return json({ status: 'revoked', finish: true }, 409);
      case 'unavailable': return json({ status: 'unavailable', finish: false }, 503);
      case 'unknown-product': return json({ status: 'unknown-product', finish: false }, 400);
      default: return json({ status: 'invalid', finish: false }, 400);
    }
  }
  // A purchase made for one account is never added to another, whoever sends it.
  if (!sameAccount(check.accountId, accountId)) return json({ status: 'wrong-account', finish: false }, 403);

  const result = await deps.store.grant({ store, transactionId: check.transactionId, accountId, productId: check.productId, pass: check.pass, token: check.token, test: check.test });
  switch (result) {
    case 'granted':
    case 'already':
      if (store === 'google' && deps.acknowledge && check.token) await deps.acknowledge(check.productId, check.token);
      return json({ status: result, finish: true });
    case 'refunded': return json({ status: 'refunded', finish: true }, 409);
    case 'other-account': return json({ status: 'wrong-account', finish: false }, 403);
    case 'no-account': return json({ status: 'sign-in', finish: false }, 401);
    default: return json({ status: 'invalid', finish: false }, 400);
  }
}

const empty = (status: number) => new Response(null, { status });

/**
 * Apple's server notification (version 2). Apple signs it, so a forged one is refused. A refund takes back the time that transaction gave.
 * Apple wants 200 for done and sends again on anything else.
 */
export async function handleAppleNotification(request: Request, deps: { store: PurchaseStore; options?: Parameters<typeof readAppleNotification>[1] }): Promise<Response> {
  let text: string;
  try { text = await request.text(); } catch { return empty(400); }
  if (text.length > BODY_MAX) return empty(413);
  let body: { signedPayload?: unknown };
  try { body = (JSON.parse(text) ?? {}) as { signedPayload?: unknown }; } catch { return empty(400); }
  const note = readAppleNotification(body.signedPayload, deps.options);
  if (note.kind === 'invalid') return empty(400);
  if (note.kind === 'refund') await deps.store.refund('apple', note.transactionId);
  return empty(200);
}

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Google Play's real-time notification, pushed by Pub/Sub to an address that carries our secret (?token=). Only a voided one-time
 * purchase of ours matters: the order was refunded, so the time it gave is taken back.
 */
export async function handleGoogleNotification(request: Request, deps: { store: PurchaseStore; secret: string | null }): Promise<Response> {
  if (!deps.secret) return empty(503);
  const given = new URL(request.url).searchParams.get('token') ?? '';
  if (!same(given, deps.secret)) return empty(403);
  let text: string;
  try { text = await request.text(); } catch { return empty(400); }
  if (text.length > BODY_MAX) return empty(413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return empty(400); }
  const note = readGoogleNotification(body);
  if (note.kind === 'invalid') return empty(400);
  if (note.kind === 'refund') await deps.store.refund('google', note.orderId);
  return empty(200);
}
