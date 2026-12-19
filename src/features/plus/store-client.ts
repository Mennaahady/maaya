import { Capacitor } from '@capacitor/core';
import { apiUrl } from '@/infrastructure/http/api-base';
import type { PassId } from './passes';
import { PRODUCT_IDS, STORE_PRODUCTS, type Store } from './store/products';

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

type PluginTransaction = { transactionId?: string; productIdentifier?: string; jwsRepresentation?: string; purchaseToken?: string };

function toTransaction(store: Store, raw: PluginTransaction): StoreTransaction | null {
  const productId = raw.productIdentifier;
  if (!productId || !PRODUCT_IDS.includes(productId)) return null;
  const proof = store === 'apple' ? raw.jwsRepresentation : raw.purchaseToken;
  const finishId = store === 'apple' ? raw.transactionId : raw.purchaseToken;
  return proof && finishId ? { store, productId, proof, finishId } : null;
}

const message = (error: unknown): string => String((error as { message?: unknown } | null)?.message ?? '');
const code = (error: unknown): string => String((error as { code?: unknown } | null)?.code ?? '');

function mapError(error: unknown): StoreError {
  if (error instanceof StoreError) return error;
  if (code(error) === 'USER_CANCELED' || /cancel/i.test(message(error))) return new StoreError('cancelled');
  if (code(error) === 'PURCHASE_PENDING' || /pending/i.test(message(error))) return new StoreError('pending');
  return new StoreError('failed');
}

/** The store of this app, or null on the website. */
export function nativeStore(): Store | null {
  try {
    if (!Capacitor.isNativePlatform()) return null;
    const platform = Capacitor.getPlatform();
    return platform === 'ios' ? 'apple' : platform === 'android' ? 'google' : null;
  } catch { return null; }
}

/** The real bridge, to Apple StoreKit 2 or Google Play Billing through @capgo/native-purchases. The plugin loads only when it is used. */
export function nativeBridge(store: Store | null = nativeStore()): StoreBridge {
  let ready: Promise<typeof import('@capgo/native-purchases')> | null = null;
  const plugin = () => (ready ??= import('@capgo/native-purchases').then(async module => {
    // Purchases stay open with the store until the server has them, so one that is lost on the way comes back on the next start.
    await module.NativePurchases.configure({ autoFinishTransactions: false });
    return module;
  }));

  return {
    store,
    async prices() {
      try {
        const { NativePurchases, PURCHASE_TYPE } = await plugin();
        const { products } = await NativePurchases.getProducts({ productIdentifiers: PRODUCT_IDS, productType: PURCHASE_TYPE.INAPP });
        const prices: Partial<Record<PassId, string>> = {};
        for (const pass of Object.keys(STORE_PRODUCTS) as PassId[]) {
          const found = products.find(product => product.identifier === STORE_PRODUCTS[pass]);
          if (found?.priceString) prices[pass] = found.priceString;
        }
        return Object.keys(prices).length === 2 ? prices : null;
      } catch { return null; }
    },
    async buy(pass, accountId) {
      if (!store) throw new StoreError('failed');
      try {
        const { NativePurchases, PURCHASE_TYPE } = await plugin();
        // The account id goes to the store with the purchase, so the server can tell whose it is. The store keeps it, and shows it to nobody.
        const raw = await NativePurchases.purchaseProduct({
          productIdentifier: STORE_PRODUCTS[pass], productType: PURCHASE_TYPE.INAPP, appAccountToken: accountId.toLowerCase(), isConsumable: false, autoAcknowledgePurchases: false,
        });
        const transaction = toTransaction(store, raw);
        if (!transaction) throw new StoreError('failed');
        return transaction;
      } catch (error) { throw mapError(error); }
    },
    async held(restore) {
      if (!store) return [];
      const { NativePurchases, PURCHASE_TYPE } = await plugin();
      const found: PluginTransaction[] = [];
      if (restore) {
        await NativePurchases.restorePurchases();
        // Apple lists past purchases here. Google lists only what is not yet consumed, which is the case that needs recovering.
        try { found.push(...(await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP })).purchases); } catch { /* the open ones below still count */ }
      }
      found.push(...(await NativePurchases.getUnfinishedTransactions()).transactions);
      const seen = new Set<string>();
      return found.flatMap(raw => {
        const transaction = toTransaction(store, raw);
        if (!transaction || seen.has(transaction.finishId)) return [];
        seen.add(transaction.finishId);
        return [transaction];
      });
    },
    async finish(transaction) {
      const { NativePurchases } = await plugin();
      if (transaction.store === 'google') await NativePurchases.consumePurchase({ purchaseToken: transaction.finishId });
      else await NativePurchases.finishTransaction({ transactionId: transaction.finishId });
    },
    async onArrival(listener) {
      if (!store) return () => {};
      const { NativePurchases } = await plugin();
      const handle = await NativePurchases.addListener('transactionUpdated', raw => {
        const transaction = toTransaction(store, raw);
        if (transaction) listener(transaction);
      });
      return () => { void handle.remove(); };
    },
  };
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
