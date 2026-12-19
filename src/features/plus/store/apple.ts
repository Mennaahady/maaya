import { X509Certificate, createPublicKey, verify as cryptoVerify } from 'node:crypto';
import { passOfProduct, STORE_APP_ID, type StoreCheck } from './products';

/**
 * Apple signs every transaction it gives the app (StoreKit 2 "JWS") and every notification it sends us. We check that signature
 * ourselves: the header carries Apple's certificate chain, the chain must end in Apple Root CA - G3 (pinned below by its SHA-256
 * fingerprint, as published on support.apple.com), each certificate must be signed by the next and be in date, and the signature
 * must verify with the first. Nothing else is believed.
 */
export const APPLE_ROOT_G3_SHA256 = '63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79';

// DER of the Apple extension ids: 1.2.840.113635.100.6.11.1 on the leaf (App Store receipt signing) and 1.2.840.113635.100.6.2.1 on the intermediate.
const LEAF_MARK = Buffer.from('2a864886f76364060b01', 'hex');
const INTERMEDIATE_MARK = Buffer.from('2a864886f76364060201', 'hex');

export type AppleOptions = { now?: Date; rootFingerprints?: string[]; bundleId?: string; leafMark?: Buffer; intermediateMark?: Buffer };

const b64url = (text: string) => Buffer.from(text, 'base64url');

/** The payload of a JWS that Apple signed, or null if anything about it does not check out. */
export function verifyAppleJws(jws: unknown, options: AppleOptions = {}): Record<string, unknown> | null {
  if (typeof jws !== 'string' || jws.length > 20_000) return null;
  const parts = jws.split('.');
  if (parts.length !== 3) return null;
  try {
    const header = JSON.parse(b64url(parts[0]).toString('utf8')) as { alg?: unknown; x5c?: unknown };
    if (header.alg !== 'ES256' || !Array.isArray(header.x5c) || header.x5c.length !== 3 || !header.x5c.every(item => typeof item === 'string')) return null;
    const chain = (header.x5c as string[]).map(item => new X509Certificate(Buffer.from(item, 'base64')));
    const now = (options.now ?? new Date()).getTime();
    for (const cert of chain) {
      if (now < new Date(cert.validFrom).getTime() || now > new Date(cert.validTo).getTime()) return null;
    }
    const roots = options.rootFingerprints ?? [APPLE_ROOT_G3_SHA256];
    if (!roots.includes(chain[2].fingerprint256)) return null;
    if (!chain[0].verify(chain[1].publicKey) || !chain[1].verify(chain[2].publicKey) || !chain[2].verify(chain[2].publicKey)) return null;
    if (!chain[0].raw.includes(options.leafMark ?? LEAF_MARK) || !chain[1].raw.includes(options.intermediateMark ?? INTERMEDIATE_MARK)) return null;
    const signed = Buffer.from(`${parts[0]}.${parts[1]}`);
    const key = createPublicKey(chain[0].publicKey.export({ type: 'spki', format: 'pem' }));
    if (!cryptoVerify('sha256', signed, { key, dsaEncoding: 'ieee-p1363' }, b64url(parts[2]))) return null;
    const payload = JSON.parse(b64url(parts[1]).toString('utf8')) as unknown;
    return payload && typeof payload === 'object' && !Array.isArray(payload) ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const text = (value: unknown): string | null => (typeof value === 'string' && value.length > 0 && value.length <= 200 ? value : null);

/**
 * One transaction from the app (or inside a notification). Checks Apple's signature, then that it is for this app, a product we sell,
 * a real or test (sandbox) purchase, and not taken back. The account it was bought for is read from what Apple signed.
 */
export function checkAppleTransaction(jws: unknown, options: AppleOptions & { allowTest?: boolean } = {}): StoreCheck {
  const payload = verifyAppleJws(jws, options);
  if (!payload) return { ok: false, reason: 'invalid' };
  if (payload.bundleId !== (options.bundleId ?? STORE_APP_ID)) return { ok: false, reason: 'wrong-app' };
  const environment = payload.environment;
  if (environment !== 'Production' && !(environment === 'Sandbox' && options.allowTest !== false)) return { ok: false, reason: 'invalid' };
  const transactionId = text(payload.transactionId);
  const productId = text(payload.productId);
  if (!transactionId || !productId) return { ok: false, reason: 'invalid' };
  const pass = passOfProduct(productId);
  if (!pass) return { ok: false, reason: 'unknown-product' };
  // A pass bought by a family member's share would add time for someone who did not pay.
  if (payload.inAppOwnershipType !== undefined && payload.inAppOwnershipType !== 'PURCHASED') return { ok: false, reason: 'invalid' };
  if (payload.revocationDate !== undefined && payload.revocationDate !== null) return { ok: false, reason: 'revoked' };
  const type = payload.type;
  if (type !== 'Non-Renewing Subscription' && type !== 'Consumable') return { ok: false, reason: 'invalid' };
  return { ok: true, transactionId, productId, pass, accountId: text(payload.appAccountToken), test: environment === 'Sandbox', token: null };
}

export type AppleNotification =
  | { kind: 'refund'; transactionId: string }
  | { kind: 'ignore' }
  | { kind: 'invalid' };

/** An App Store Server Notification (version 2): only a refund or revoke matters here. Anything else is acknowledged and ignored. */
export function readAppleNotification(signedPayload: unknown, options: AppleOptions = {}): AppleNotification {
  const outer = verifyAppleJws(signedPayload, options);
  if (!outer) return { kind: 'invalid' };
  const data = outer.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== 'object' || data.bundleId !== (options.bundleId ?? STORE_APP_ID)) return { kind: 'invalid' };
  if (outer.notificationType !== 'REFUND' && outer.notificationType !== 'REVOKE') return { kind: 'ignore' };
  const inner = verifyAppleJws(data.signedTransactionInfo, options);
  if (!inner || inner.bundleId !== (options.bundleId ?? STORE_APP_ID)) return { kind: 'invalid' };
  const transactionId = text(inner.transactionId);
  return transactionId ? { kind: 'refund', transactionId } : { kind: 'invalid' };
}
