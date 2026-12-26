import { Capacitor } from '@capacitor/core';
import { apiUrl } from '@/infrastructure/http/api-base';
import type { PassId } from './passes';
import type { Store } from './store/products';

/**
 * Buying Plus inside the iPhone and Android apps. The store takes the payment and the server checks it (see src/features/plus/store).
 * The app never decides that Plus is on: it hands the store's proof to the server and then asks the server how long Plus runs.
 */

/** One purchase as the app holds it: the proof to send, and what to close it with once the server has answered. */
export type StoreTransaction = { store: Store; productId: string; proof: string; finishId: string };

export class StoreError extends Error {
  constructor(public reason: 'cancelled' | 'pending' | 'failed') { super(reason); }
}

/** Everything the panel needs from a store. The real one is below; tests pass a fake. */
export type StoreBridge = {
  /** The store this app is bought from, or null on the website. */
  store: Store | null;
  /** The store's own price text for each pass, or null when the store could not be asked. */
  prices(): Promise<Partial<Record<PassId, string>> | null>;
  /** Opens the store's payment sheet. Throws StoreError. */
  buy(pass: PassId, accountId: string): Promise<StoreTransaction>;
  /** Purchases the store still holds open, found again after a restart or a restore. */
  held(restore: boolean): Promise<StoreTransaction[]>;
  /** Closes a purchase with the store, once the server has it. */
  finish(transaction: StoreTransaction): Promise<void>;
  /** Purchases that arrive later (a payment that was waiting, or one finished on another screen). Returns the way to stop listening. */
  onArrival(listener: (transaction: StoreTransaction) => void): Promise<() => void>;
};

/** The store of this app, or null on the website. */
export function nativeStore(): Store | null {
  try {
    if (!Capacitor.isNativePlatform()) return null;
    const platform = Capacitor.getPlatform();
    return platform === 'ios' ? 'apple' : platform === 'android' ? 'google' : null;
  } catch { return null; }
}

export type ReportResult =
  | { ok: true; status: 'granted' | 'already'; finish: boolean }
  | { ok: false; reason: 'pending' | 'refunded' | 'revoked' | 'wrong-account' | 'sign-in' | 'busy' | 'unavailable' | 'invalid'; finish: boolean };

/** Hands a purchase to the server to check, and says what it decided. `finish` is the server's word that the purchase can be closed with the store. */
export async function reportPurchase(token: string, transaction: StoreTransaction, fetcher: typeof fetch = fetch): Promise<ReportResult> {
  try {
    const response = await fetcher(apiUrl('/api/plus/purchase'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ store: transaction.store, proof: transaction.proof, productId: transaction.productId }),
    });
    const body = (await response.json().catch(() => ({}))) as { status?: unknown; finish?: unknown };
    const finish = body.finish === true;
    if (response.ok && (body.status === 'granted' || body.status === 'already')) return { ok: true, status: body.status, finish };
    if (response.status === 202) return { ok: false, reason: 'pending', finish: false };
    if (response.status === 401) return { ok: false, reason: 'sign-in', finish: false };
    if (response.status === 429) return { ok: false, reason: 'busy', finish: false };
    if (body.status === 'refunded' || body.status === 'revoked' || body.status === 'wrong-account') return { ok: false, reason: body.status, finish };
    return { ok: false, reason: response.status >= 500 ? 'unavailable' : 'invalid', finish: false };
  } catch {
    return { ok: false, reason: 'unavailable', finish: false };
  }
}

/** What happened to a group of purchases. */
export type SyncSummary = { granted: number; already: number; pending: number; wrongAccount: number; refunded: number; failed: number };

/** Sends each purchase to the server and closes the ones it has settled. One after another, so the server is never flooded. */
export async function syncPurchases(bridge: StoreBridge, token: string, transactions: StoreTransaction[], fetcher: typeof fetch = fetch): Promise<SyncSummary> {
  const summary: SyncSummary = { granted: 0, already: 0, pending: 0, wrongAccount: 0, refunded: 0, failed: 0 };
  for (const transaction of transactions) {
    const result = await reportPurchase(token, transaction, fetcher);
    if (result.finish) { try { await bridge.finish(transaction); } catch { /* it is offered again on the next start */ } }
    if (result.ok) summary[result.status] += 1;
    else if (result.reason === 'pending') summary.pending += 1;
    else if (result.reason === 'wrong-account') summary.wrongAccount += 1;
    else if (result.reason === 'refunded' || result.reason === 'revoked') summary.refunded += 1;
    else summary.failed += 1;
  }
  return summary;
}
