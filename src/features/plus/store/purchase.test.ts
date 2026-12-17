// @vitest-environment node
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appleTestChain } from '@/test/apple-chain';
import { checkAppleTransaction } from './apple';
import { checkGooglePurchase, forgetAccessToken, googleKey, readGoogleNotification, signAssertion } from './google';
import { STORE_APP_ID, STORE_PRODUCTS, type StoreCheck } from './products';
import { handleAppleNotification, handleGoogleNotification, handlePurchase, type GrantResult, type PurchaseDeps, type PurchaseStore } from './purchase';
import config from '../../../../capacitor.config';
import { allowTestPurchases, googleNotificationSecret } from './server';

const ME = '11111111-2222-4333-8444-555555555555';
const OTHER = '99999999-2222-4333-8444-555555555555';
const chain = appleTestChain();
const tx = (over: Record<string, unknown> = {}) => ({ transactionId: 'A-1', bundleId: 'com.maayaapp.app', productId: STORE_PRODUCTS.month, type: 'Non-Renewing Subscription', appAccountToken: ME, environment: 'Production', inAppOwnershipType: 'PURCHASED', ...over });

/** A database that remembers what it granted, as the real one does: once for each transaction, for the account that sent it first. */
function fakeStore(): PurchaseStore & { grants: unknown[]; refunds: string[] } {
  const seen = new Map<string, string>();
  const refunded = new Set<string>();
  const grants: unknown[] = [];
  const refunds: string[] = [];
  return {
    grants, refunds,
    async grant(input) {
      const id = `${input.store}:${input.transactionId}`;
      if (refunded.has(id)) return 'refunded';
      if (seen.has(id)) return seen.get(id) === input.accountId ? 'already' : 'other-account';
      seen.set(id, input.accountId);
      grants.push(input);
      return 'granted' satisfies GrantResult;
    },
    async refund(store, transactionId) { refunds.push(`${store}:${transactionId}`); const had = seen.has(`${store}:${transactionId}`); if (had) refunded.add(`${store}:${transactionId}`); return had; },
  };
}

function deps(over: Partial<PurchaseDeps> = {}): PurchaseDeps & { store: ReturnType<typeof fakeStore> } {
  const store = fakeStore();
  return {
    enabled: true, allow: () => true, accountOf: async token => (token === 'me' ? ME : token === 'other' ? OTHER : null), store,
    apple: jws => checkAppleTransaction(jws, { rootFingerprints: [chain.rootFingerprint] }),
    google: null,
    ...over,
  } as PurchaseDeps & { store: ReturnType<typeof fakeStore> };
}

const post = (body: unknown, headers: Record<string, string> = { authorization: 'Bearer me' }) =>
  new Request('https://maayaapp.com/api/plus/purchase', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
const reply = async (response: Response) => ({ status: response.status, body: await response.json() });
const apple = (over: Record<string, unknown> = {}) => ({ store: 'apple', proof: chain.jws(tx(over)) });

describe('handlePurchase with Apple', () => {
  it('grants a good purchase for the signed-in account, once', async () => {
    const d = deps();
    expect(await reply(await handlePurchase(post(apple()), d))).toEqual({ status: 200, body: { status: 'granted', finish: true } });
    expect(d.store.grants).toEqual([{ store: 'apple', transactionId: 'A-1', accountId: ME, productId: STORE_PRODUCTS.month, pass: 'month', token: null, test: false }]);
  });

  it('grants nothing when the same purchase is sent again (a replay, a restore)', async () => {
    const d = deps();
    await handlePurchase(post(apple()), d);
    expect(await reply(await handlePurchase(post(apple()), d))).toEqual({ status: 200, body: { status: 'already', finish: true } });
    expect(d.store.grants).toHaveLength(1);
  });

  it('refuses a purchase made for another app', async () => {
    const d = deps();
    expect(await reply(await handlePurchase(post(apple({ bundleId: 'com.other.app' })), d))).toEqual({ status: 400, body: { status: 'invalid', finish: false } });
    expect(d.store.grants).toHaveLength(0);
  });

  it('refuses a purchase made for another account, and one that names no account', async () => {
    const d = deps();
    expect(await reply(await handlePurchase(post(apple({ appAccountToken: OTHER })), d))).toEqual({ status: 403, body: { status: 'wrong-account', finish: false } });
    expect(await reply(await handlePurchase(post(apple({ appAccountToken: undefined })), d))).toEqual({ status: 403, body: { status: 'wrong-account', finish: false } });
    expect(d.store.grants).toHaveLength(0);
  });

  it('refuses a purchase another account already used, even when it names the right account', async () => {
    const d = deps();
    await handlePurchase(post(apple(), { authorization: 'Bearer me' }), d);
    const store: PurchaseStore = { ...d.store, grant: async () => 'other-account' };
    expect(await reply(await handlePurchase(post(apple(), { authorization: 'Bearer me' }), { ...d, store }))).toEqual({ status: 403, body: { status: 'wrong-account', finish: false } });
  });

  it('refuses a purchase Apple has taken back, and says the app may close it', async () => {
    const d = deps();
    expect(await reply(await handlePurchase(post(apple({ revocationDate: 1_800_000_000_000 })), d))).toEqual({ status: 409, body: { status: 'revoked', finish: true } });
    expect(d.store.grants).toHaveLength(0);
  });

  it('gives no time back for a transaction that was refunded before', async () => {
    const d = deps();
    await handlePurchase(post(apple()), d);
    await d.store.refund('apple', 'A-1');
    expect(await reply(await handlePurchase(post(apple()), d))).toEqual({ status: 409, body: { status: 'refunded', finish: true } });
  });

  it('refuses a message Apple did not sign, an unknown product and a made-up pass length', async () => {
    const d = deps();
    expect((await handlePurchase(post({ store: 'apple', proof: appleTestChain().jws(tx()) }), d)).status).toBe(400);
    expect(await reply(await handlePurchase(post(apple({ productId: 'com.maayaapp.app.plus.week' })), d))).toEqual({ status: 400, body: { status: 'unknown-product', finish: false } });
    expect(d.store.grants).toHaveLength(0);
  });

  it('marks a sandbox purchase as a test', async () => {
    const d = deps();
    await handlePurchase(post(apple({ environment: 'Sandbox' })), d);
    expect(d.store.grants[0]).toMatchObject({ test: true });
  });
});

describe('handlePurchase, the door', () => {
  it('needs a sign-in that is valid', async () => {
    const d = deps();
    expect((await handlePurchase(post(apple(), {}), d)).status).toBe(401);
    expect((await handlePurchase(post(apple(), { authorization: 'Bearer nobody' }), d)).status).toBe(401);
  });

  it('says it is not available before the database is set up, and rate limits', async () => {
    expect((await handlePurchase(post(apple()), deps({ enabled: false }))).status).toBe(503);
    expect((await handlePurchase(post(apple()), deps({ allow: () => false }))).status).toBe(429);
  });

  it('refuses a body that is not what we sent', async () => {
    const d = deps();
    for (const body of ['not json', {}, { store: 'amazon', proof: 'x' }, { store: 'apple' }, { store: 'google', proof: 'tok' }, { store: 'apple', proof: 'x'.repeat(30_000) }]) {
      expect((await handlePurchase(post(body), d)).status, JSON.stringify(body).slice(0, 40)).toBeGreaterThanOrEqual(400);
    }
    expect(d.store.grants).toHaveLength(0);
  });

  it('says it is not available for Google until the service account is set', async () => {
    expect((await handlePurchase(post({ store: 'google', proof: 'tok', productId: STORE_PRODUCTS.month }), deps())).status).toBe(503);
  });
});

describe('handlePurchase with Google', () => {
  const ok = (over: Partial<Extract<StoreCheck, { ok: true }>> = {}): StoreCheck => ({ ok: true, transactionId: 'GPA.1', productId: STORE_PRODUCTS.year, pass: 'year', accountId: ME, test: false, token: 'tok', ...over });
  const body = { store: 'google', proof: 'tok', productId: STORE_PRODUCTS.year };

  it('grants, and tells Google it was granted', async () => {
    const acknowledge = vi.fn(async () => {});
    const d = deps({ google: async () => ok(), acknowledge });
    expect(await reply(await handlePurchase(post(body), d))).toEqual({ status: 200, body: { status: 'granted', finish: true } });
    expect(d.store.grants[0]).toMatchObject({ store: 'google', transactionId: 'GPA.1', pass: 'year', token: 'tok' });
    expect(acknowledge).toHaveBeenCalledWith(STORE_PRODUCTS.year, 'tok');
  });

  it('keeps a pending purchase open and grants nothing', async () => {
    const d = deps({ google: async () => ({ ok: false, reason: 'pending' }) });
    expect(await reply(await handlePurchase(post(body), d))).toEqual({ status: 202, body: { status: 'pending', finish: false } });
  });

  it('refuses a purchase made for another account', async () => {
    const d = deps({ google: async () => ok({ accountId: OTHER }) });
    expect((await handlePurchase(post(body), d)).status).toBe(403);
    expect(d.store.grants).toHaveLength(0);
  });

  it('keeps the purchase when Google cannot be asked, so the app tries again', async () => {
    const d = deps({ google: async () => ({ ok: false, reason: 'unavailable' }) });
    expect(await reply(await handlePurchase(post(body), d))).toEqual({ status: 503, body: { status: 'unavailable', finish: false } });
  });
});

describe('checkGooglePurchase', () => {
  const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = { email: 'sa@project.iam.gserviceaccount.com', privateKey: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() };
  const purchase = (over: Record<string, unknown> = {}) => ({ purchaseState: 0, consumptionState: 0, acknowledgementState: 0, orderId: 'GPA.3300-1111-2222-33333', obfuscatedExternalAccountId: ME, ...over });
  /** A fake Google: the token swap, then the purchase lookup. */
  const google = (answer: Response | (() => Response)) => vi.fn(async (url: string | URL | Request, ...rest: [RequestInit?]) => {
    void rest;
    const address = String(url);
    if (address === 'https://oauth2.googleapis.com/token') return Response.json({ access_token: 'access-1', expires_in: 3600 });
    return typeof answer === 'function' ? answer() : answer.clone();
  });
  beforeEach(() => forgetAccessToken());

  it('reads a paid purchase, with the order id as the transaction and the account Google holds', async () => {
    const fetcher = google(Response.json(purchase()));
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 'token-1', { fetcher: fetcher as never })).toEqual({ ok: true, transactionId: 'GPA.3300-1111-2222-33333', productId: STORE_PRODUCTS.month, pass: 'month', accountId: ME, test: false, token: 'token-1' });
    const lookup = fetcher.mock.calls.find(([url]) => String(url).includes('/purchases/products/'))!;
    expect(String(lookup[0])).toBe(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.maayaapp.app/purchases/products/${STORE_PRODUCTS.month}/tokens/token-1`);
    expect((lookup[1] as RequestInit).headers).toMatchObject({ Authorization: 'Bearer access-1' });
  });

  it('signs the token request as the service account, with the Play scope', () => {
    const assertion = signAssertion(key, new Date('2026-12-15T10:00:00Z')).split('.');
    const [head, body] = assertion.slice(0, 2).map(part => JSON.parse(Buffer.from(part, 'base64url').toString()));
    expect(createVerify('RSA-SHA256').update(`${assertion[0]}.${assertion[1]}`).verify(pair.publicKey, Buffer.from(assertion[2], 'base64url'))).toBe(true);
    expect(head).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(body).toMatchObject({ iss: key.email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token' });
  });

  it('says pending for a purchase still being paid, revoked for a cancelled or refunded one', async () => {
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { fetcher: google(Response.json(purchase({ purchaseState: 2 }))) as never })).toEqual({ ok: false, reason: 'pending' });
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { fetcher: google(Response.json(purchase({ purchaseState: 1 }))) as never })).toEqual({ ok: false, reason: 'revoked' });
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { fetcher: google(Response.json(purchase({ refundableQuantity: 0 }))) as never })).toEqual({ ok: false, reason: 'revoked' });
  });

  it('refuses a token Google does not know, a product we do not sell and a promo or rewarded purchase', async () => {
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { fetcher: google(new Response('no', { status: 404 })) as never })).toEqual({ ok: false, reason: 'invalid' });
    expect(await checkGooglePurchase(key, 'com.maayaapp.app.plus.week', 't', { fetcher: google(Response.json(purchase())) as never })).toEqual({ ok: false, reason: 'unknown-product' });
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { fetcher: google(Response.json(purchase({ purchaseType: 1 }))) as never })).toEqual({ ok: false, reason: 'invalid' });
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 'bad token/../x', { fetcher: google(Response.json(purchase())) as never })).toEqual({ ok: false, reason: 'invalid' });
  });

  it('marks a licence tester’s purchase as a test, and refuses it when tests are off', async () => {
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { fetcher: google(Response.json(purchase({ purchaseType: 0 }))) as never })).toMatchObject({ ok: true, test: true });
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { allowTest: false, fetcher: google(Response.json(purchase({ purchaseType: 0 }))) as never })).toEqual({ ok: false, reason: 'invalid' });
  });

  it('says unavailable, not invalid, when Google or the token swap fails', async () => {
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { fetcher: google(new Response('x', { status: 500 })) as never })).toEqual({ ok: false, reason: 'unavailable' });
    forgetAccessToken();
    expect(await checkGooglePurchase(key, STORE_PRODUCTS.month, 't', { fetcher: (async () => new Response('no', { status: 401 })) as never })).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('the app id the stores are asked about', () => {
  it('is the app id in capacitor.config.ts, and the product ids start with it', () => {
    expect(STORE_APP_ID).toBe(config.appId);
    for (const id of Object.values(STORE_PRODUCTS)) expect(id.startsWith(`${config.appId}.`)).toBe(true);
  });
});

describe('settings', () => {
  it('reads the Google key only when it is whole', () => {
    const pem = '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n';
    expect(googleKey({ GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: 'a@b.iam', private_key: pem }) })).toEqual({ email: 'a@b.iam', privateKey: pem });
    for (const value of [undefined, '', 'not json', '{}', JSON.stringify({ client_email: 'a@b.iam' }), JSON.stringify({ client_email: 'nope', private_key: pem })]) expect(googleKey({ GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: value })).toBeNull();
  });

  it('accepts test purchases unless told not to', () => {
    expect(allowTestPurchases({})).toBe(true);
    expect(allowTestPurchases({ STORE_ALLOW_TEST_PURCHASES: 'false' })).toBe(false);
    expect(googleNotificationSecret({ GOOGLE_PLAY_NOTIFICATION_TOKEN: 'short' })).toBeNull();
    expect(googleNotificationSecret({ GOOGLE_PLAY_NOTIFICATION_TOKEN: 'a-long-enough-secret-value' })).toBe('a-long-enough-secret-value');
  });
});

describe('refund notifications', () => {
  const appleNote = (type: string, inner = tx()) => chain.jws({ notificationType: type, data: { bundleId: 'com.maayaapp.app', signedTransactionInfo: chain.jws(inner) } });
  const applePost = (signedPayload: unknown) => new Request('https://maayaapp.com/api/plus/apple-notifications', { method: 'POST', body: JSON.stringify({ signedPayload }) });
  const options = { rootFingerprints: [chain.rootFingerprint] };

  it('takes back what Apple refunded, only on a signed notice', async () => {
    const store = fakeStore();
    expect((await handleAppleNotification(applePost(appleNote('REFUND')), { store, options })).status).toBe(200);
    expect(store.refunds).toEqual(['apple:A-1']);
    expect((await handleAppleNotification(applePost(appleNote('DID_RENEW')), { store, options })).status).toBe(200);
    expect(store.refunds).toHaveLength(1);
    expect((await handleAppleNotification(applePost(appleTestChain().jws({ notificationType: 'REFUND' })), { store, options })).status).toBe(400);
    expect((await handleAppleNotification(new Request('https://x.test', { method: 'POST', body: 'nope' }), { store, options })).status).toBe(400);
    expect(store.refunds).toHaveLength(1);
  });

  const push = (note: unknown, query = '?token=the-secret-token-value') =>
    new Request(`https://maayaapp.com/api/plus/google-notifications${query}`, { method: 'POST', body: JSON.stringify({ message: { data: Buffer.from(JSON.stringify(note)).toString('base64'), messageId: '1' }, subscription: 's' }) });
  const voided = { version: '1.0', packageName: 'com.maayaapp.app', eventTimeMillis: '1', voidedPurchaseNotification: { purchaseToken: 't', orderId: 'GPA.3300-1', productType: 2, refundType: 1 } };
  const secret = 'the-secret-token-value';

  it('takes back what Google voided, only with the secret in the address', async () => {
    const store = fakeStore();
    expect((await handleGoogleNotification(push(voided), { store, secret })).status).toBe(200);
    expect(store.refunds).toEqual(['google:GPA.3300-1']);
    expect((await handleGoogleNotification(push(voided, '?token=wrong-secret-value!!'), { store, secret })).status).toBe(403);
    expect((await handleGoogleNotification(push(voided, ''), { store, secret })).status).toBe(403);
    expect((await handleGoogleNotification(push(voided), { store, secret: null })).status).toBe(503);
    expect(store.refunds).toHaveLength(1);
  });

  it('ignores a purchase that is not ours or not a one-time product, and every other notice', async () => {
    const store = fakeStore();
    expect((await handleGoogleNotification(push({ ...voided, packageName: 'com.other.app' }), { store, secret })).status).toBe(400);
    expect((await handleGoogleNotification(push({ ...voided, voidedPurchaseNotification: { ...voided.voidedPurchaseNotification, productType: 1 } }), { store, secret })).status).toBe(200);
    expect((await handleGoogleNotification(push({ version: '1.0', packageName: 'com.maayaapp.app', testNotification: { version: '1.0' } }), { store, secret })).status).toBe(200);
    expect(store.refunds).toEqual([]);
    expect(readGoogleNotification({ message: { data: 5 } })).toEqual({ kind: 'invalid' });
  });
});
