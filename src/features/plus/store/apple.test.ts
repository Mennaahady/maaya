// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { appleTestChain } from '@/test/apple-chain';
import { APPLE_ROOT_G3_SHA256, checkAppleTransaction, readAppleNotification, verifyAppleJws } from './apple';
import { STORE_PRODUCTS } from './products';

const ACCOUNT = '11111111-2222-4333-8444-555555555555';
const tx = (over: Record<string, unknown> = {}) => ({
  transactionId: '2000000123456', originalTransactionId: '2000000123456', bundleId: 'com.maayaapp.app', productId: STORE_PRODUCTS.month,
  type: 'Non-Renewing Subscription', appAccountToken: ACCOUNT, environment: 'Production', inAppOwnershipType: 'PURCHASED', purchaseDate: 1_800_000_000_000, ...over,
});

describe('the pinned Apple root', () => {
  it('is Apple Root CA - G3 as Apple publishes it', () => {
    expect(APPLE_ROOT_G3_SHA256).toBe('63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79');
  });
});

describe('verifyAppleJws', () => {
  it('believes a message signed through a chain that ends in the pinned root', () => {
    const chain = appleTestChain();
    expect(verifyAppleJws(chain.jws({ a: 1 }), { rootFingerprints: [chain.rootFingerprint] })).toEqual({ a: 1 });
  });

  it('refuses a chain that does not end in Apple’s root, which is what a forger has', () => {
    const chain = appleTestChain();
    expect(verifyAppleJws(chain.jws({ a: 1 }))).toBeNull();
    expect(verifyAppleJws(chain.jws({ a: 1 }), { rootFingerprints: [appleTestChain().rootFingerprint] })).toBeNull();
  });

  it('refuses an expired chain, a broken link, a missing Apple mark, a changed payload and a changed signature', () => {
    const good = appleTestChain();
    const roots = (c: { rootFingerprint: string }) => ({ rootFingerprints: [c.rootFingerprint] });
    const expired = appleTestChain({ expired: true });
    expect(verifyAppleJws(expired.jws({ a: 1 }), roots(expired))).toBeNull();
    const broken = appleTestChain({ swapRoot: true });
    expect(verifyAppleJws(broken.jws({ a: 1 }), roots(broken))).toBeNull();
    const unmarked = appleTestChain({ noLeafMark: true });
    expect(verifyAppleJws(unmarked.jws({ a: 1 }), roots(unmarked))).toBeNull();
    const [head, , sig] = good.jws({ a: 1 }).split('.');
    expect(verifyAppleJws(`${head}.${Buffer.from('{"a":2}').toString('base64url')}.${sig}`, roots(good))).toBeNull();
    const jws = good.jws({ a: 1 });
    expect(verifyAppleJws(jws.slice(0, -4) + 'AAAA', roots(good))).toBeNull();
  });

  it('refuses anything that is not a three part ES256 message', () => {
    for (const value of [null, 42, '', 'a.b', 'a.b.c.d', 'x'.repeat(30_000), `${Buffer.from('{"alg":"none"}').toString('base64url')}.e30.`]) expect(verifyAppleJws(value)).toBeNull();
  });
});

describe('checkAppleTransaction', () => {
  const chain = appleTestChain();
  const options = { rootFingerprints: [chain.rootFingerprint] };
  const check = (over: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => checkAppleTransaction(chain.jws(tx(over)), { ...options, ...extra });

  it('accepts a real purchase and reads the account and pass from what Apple signed', () => {
    expect(check()).toEqual({ ok: true, transactionId: '2000000123456', productId: STORE_PRODUCTS.month, pass: 'month', accountId: ACCOUNT, test: false, token: null });
    expect(check({ productId: STORE_PRODUCTS.year })).toMatchObject({ ok: true, pass: 'year' });
    expect(check({ type: 'Consumable' })).toMatchObject({ ok: true });
  });

  it('marks a sandbox purchase as a test, and refuses it when tests are switched off', () => {
    expect(check({ environment: 'Sandbox' })).toMatchObject({ ok: true, test: true });
    expect(check({ environment: 'Sandbox' }, { allowTest: false })).toEqual({ ok: false, reason: 'invalid' });
    expect(check({ environment: 'Xcode' })).toEqual({ ok: false, reason: 'invalid' });
  });

  it('refuses a purchase made for another app', () => {
    expect(check({ bundleId: 'com.other.app' })).toEqual({ ok: false, reason: 'wrong-app' });
    expect(check({ bundleId: undefined })).toEqual({ ok: false, reason: 'wrong-app' });
  });

  it('refuses a product we do not sell, a type we do not sell, and a share from a family member', () => {
    expect(check({ productId: 'com.maayaapp.app.plus.lifetime' })).toEqual({ ok: false, reason: 'unknown-product' });
    expect(check({ type: 'Auto-Renewable Subscription' })).toEqual({ ok: false, reason: 'invalid' });
    expect(check({ inAppOwnershipType: 'FAMILY_SHARED' })).toEqual({ ok: false, reason: 'invalid' });
  });

  it('refuses a purchase Apple has already taken back', () => {
    expect(check({ revocationDate: 1_800_000_100_000, revocationReason: 0 })).toEqual({ ok: false, reason: 'revoked' });
  });

  it('refuses a message nobody at Apple signed', () => {
    expect(checkAppleTransaction(appleTestChain().jws(tx()))).toEqual({ ok: false, reason: 'invalid' });
  });

  it('gives no account when the purchase carried none, so the caller can refuse it', () => {
    expect(check({ appAccountToken: undefined })).toMatchObject({ ok: true, accountId: null });
  });
});

describe('readAppleNotification', () => {
  const chain = appleTestChain();
  const options = { rootFingerprints: [chain.rootFingerprint] };
  const note = (type: string, inner: Record<string, unknown> = tx(), data: Record<string, unknown> = {}) =>
    chain.jws({ notificationType: type, data: { bundleId: 'com.maayaapp.app', environment: 'Production', signedTransactionInfo: chain.jws(inner), ...data } });

  it('turns a refund or a revoke into the transaction to take back', () => {
    expect(readAppleNotification(note('REFUND'), options)).toEqual({ kind: 'refund', transactionId: '2000000123456' });
    expect(readAppleNotification(note('REVOKE'), options)).toEqual({ kind: 'refund', transactionId: '2000000123456' });
  });

  it('ignores every other kind of notification', () => {
    expect(readAppleNotification(note('DID_RENEW'), options)).toEqual({ kind: 'ignore' });
    expect(readAppleNotification(note('CONSUMPTION_REQUEST'), options)).toEqual({ kind: 'ignore' });
  });

  it('refuses a forged one, one for another app, and one whose inner transaction is for another app', () => {
    expect(readAppleNotification(note('REFUND'))).toEqual({ kind: 'invalid' });
    expect(readAppleNotification(note('REFUND', tx(), { bundleId: 'com.other.app' }), options)).toEqual({ kind: 'invalid' });
    expect(readAppleNotification(note('REFUND', tx({ bundleId: 'com.other.app' })), options)).toEqual({ kind: 'invalid' });
    expect(readAppleNotification(undefined, options)).toEqual({ kind: 'invalid' });
  });
});
