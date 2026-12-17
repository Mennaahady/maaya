import { createSign } from 'node:crypto';
import { passOfProduct, STORE_APP_ID, type StoreCheck } from './products';

type Env = Record<string, string | undefined>;
type Fetcher = typeof fetch;

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';

export type GoogleKey = { email: string; privateKey: string };

/**
 * The service account that may look at our purchases. Its key (the whole JSON file from Google Cloud) is held only in the server's
 * GOOGLE_PLAY_SERVICE_ACCOUNT_JSON setting. Null until it is set and has both parts, so a half setup never answers.
 */
export function googleKey(env: Env = process.env): GoogleKey | null {
  const raw = env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const email = parsed.client_email;
    const privateKey = parsed.private_key;
    return typeof email === 'string' && /^[^@\s]+@[^@\s]+$/.test(email) && typeof privateKey === 'string' && privateKey.includes('PRIVATE KEY') ? { email, privateKey } : null;
  } catch {
    return null;
  }
}

const b64 = (value: string | Buffer) => Buffer.from(value).toString('base64url');

/** The signed request Google swaps for a short-lived access token. */
export function signAssertion(key: GoogleKey, now: Date = new Date()): string {
  const iat = Math.floor(now.getTime() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64(JSON.stringify({ iss: key.email, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 3000 }));
  return `${head}.${body}.${b64(createSign('RSA-SHA256').update(`${head}.${body}`).sign(key.privateKey))}`;
}

let cached: { email: string; token: string; until: number } | null = null;

/** An access token for the Play Developer API, kept in this server's memory until a minute before it ends. */
export async function accessToken(key: GoogleKey, fetcher: Fetcher = fetch, now: Date = new Date()): Promise<string | null> {
  if (cached && cached.email === key.email && cached.until > now.getTime() + 60_000) return cached.token;
  try {
    const response = await fetcher(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: signAssertion(key, now) }),
    });
    if (!response.ok) return null;
    const { access_token, expires_in } = (await response.json()) as { access_token?: unknown; expires_in?: unknown };
    if (typeof access_token !== 'string') return null;
    cached = { email: key.email, token: access_token, until: now.getTime() + (typeof expires_in === 'number' ? expires_in : 3000) * 1000 };
    return access_token;
  } catch {
    return null;
  }
}

export function forgetAccessToken(): void { cached = null; }

/** What Google says about one purchase (purchases.products.get). Only the fields we use. */
export type GooglePurchase = {
  purchaseState?: number; consumptionState?: number; acknowledgementState?: number; purchaseType?: number;
  orderId?: string; productId?: string; obfuscatedExternalAccountId?: string; refundableQuantity?: number; quantity?: number;
};

const SAFE_PART = /^[A-Za-z0-9._\-]{1,1000}$/;

/** Asks Google about a purchase token. 'missing' when Google does not know it (a made-up or another app's token). Null when Google could not be asked. */
export async function fetchGooglePurchase(key: GoogleKey, productId: string, purchaseToken: string, fetcher: Fetcher = fetch): Promise<GooglePurchase | 'missing' | null> {
  if (!SAFE_PART.test(productId) || !SAFE_PART.test(purchaseToken)) return 'missing';
  const token = await accessToken(key, fetcher);
  if (!token) return null;
  try {
    const response = await fetcher(`${API}/${STORE_APP_ID}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`, { headers: { Authorization: `Bearer ${token}` } });
    if (response.status === 400 || response.status === 404 || response.status === 410) return 'missing';
    if (response.status === 401) forgetAccessToken();
    if (!response.ok) return null;
    const body = (await response.json()) as unknown;
    return body && typeof body === 'object' ? (body as GooglePurchase) : null;
  } catch {
    return null;
  }
}

/** Tells Google the purchase was granted, so it is not refunded after three days. Best effort: a failure here does not undo the grant. */
export async function acknowledgeGooglePurchase(key: GoogleKey, productId: string, purchaseToken: string, fetcher: Fetcher = fetch): Promise<void> {
  if (!SAFE_PART.test(productId) || !SAFE_PART.test(purchaseToken)) return;
  const token = await accessToken(key, fetcher);
  if (!token) return;
  try {
    await fetcher(`${API}/${STORE_APP_ID}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: '{}',
    });
  } catch { /* the app consumes the purchase too */ }
}

/**
 * Checks one purchase the app reports. The product must be one we sell, Google must know the token for that product, the purchase
 * must be paid (not pending, not cancelled), and it must carry an order id. The account it was made for is what Google holds.
 */
export async function checkGooglePurchase(key: GoogleKey, productId: unknown, purchaseToken: unknown, options: { allowTest?: boolean; fetcher?: Fetcher } = {}): Promise<StoreCheck> {
  const pass = passOfProduct(productId);
  if (!pass) return { ok: false, reason: 'unknown-product' };
  if (typeof purchaseToken !== 'string' || !SAFE_PART.test(purchaseToken)) return { ok: false, reason: 'invalid' };
  const purchase = await fetchGooglePurchase(key, productId as string, purchaseToken, options.fetcher);
  if (purchase === null) return { ok: false, reason: 'unavailable' };
  if (purchase === 'missing') return { ok: false, reason: 'invalid' };
  if (purchase.purchaseState === 2) return { ok: false, reason: 'pending' };
  if (purchase.purchaseState !== 0) return { ok: false, reason: 'revoked' };
  // Promo codes and rewarded video are not sales of ours: only a normal purchase, or a licence tester's, gives time.
  const test = purchase.purchaseType === 0;
  if ((purchase.purchaseType !== undefined && !test) || (test && options.allowTest === false)) return { ok: false, reason: 'invalid' };
  if (purchase.refundableQuantity === 0) return { ok: false, reason: 'revoked' };
  if (typeof purchase.orderId !== 'string' || !purchase.orderId) return { ok: false, reason: 'invalid' };
  return { ok: true, transactionId: purchase.orderId, productId: productId as string, pass, accountId: purchase.obfuscatedExternalAccountId ?? null, test, token: purchaseToken };
}

export type GoogleNotification = { kind: 'refund'; orderId: string } | { kind: 'ignore' } | { kind: 'invalid' };

/**
 * A Pub/Sub push from Google Play (real-time developer notification). Only a voided one-time purchase for our app matters:
 * it says an order was refunded or charged back. Everything else is acknowledged and ignored.
 */
export function readGoogleNotification(body: unknown): GoogleNotification {
  try {
    const data = ((body as { message?: { data?: unknown } } | null)?.message?.data);
    if (typeof data !== 'string' || data.length > 20_000) return { kind: 'invalid' };
    const note = JSON.parse(Buffer.from(data, 'base64').toString('utf8')) as { packageName?: unknown; voidedPurchaseNotification?: { orderId?: unknown; productType?: unknown } };
    if (note.packageName !== STORE_APP_ID) return { kind: 'invalid' };
    const voided = note.voidedPurchaseNotification;
    if (!voided) return { kind: 'ignore' };
    if (voided.productType !== 2 || typeof voided.orderId !== 'string' || !/^[A-Za-z0-9._\-]{1,100}$/.test(voided.orderId)) return { kind: 'ignore' };
    return { kind: 'refund', orderId: voided.orderId };
  } catch {
    return { kind: 'invalid' };
  }
}
