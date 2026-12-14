// @vitest-environment node
import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { handleAgentRequest } from '@/lib/agent/handler';
import { accessFromAnswer, createModelAccess, freePerDay, signedOutPerDay, freeFullAnswerFromEnv, modelAccessFromEnv } from './access';
import { handleCheckout } from './checkout';
import { createSession, kashierConfig, pickSessionUrl, signatureText, verifySignature } from './kashier';
import { isPass, priceLabel, priceText } from './passes';
import { handleWebhook, type Order, type WebhookStore } from './webhook';

const API_KEY = 'payment-api-key';
const SECRET = 'secret-key';
const ORDER = '11111111-1111-4111-8111-111111111111';

describe('passes', () => {
  it('sells two passes in pounds, written the way Kashier and a reader want them', () => {
    expect(priceText('month')).toBe('60.00');
    expect(priceText('year')).toBe('600.00');
    expect(priceLabel('month')).toMatch(/^EGP\s?60$/);
    expect(priceLabel('year')).toMatch(/^EGP\s?600$/);
    expect(isPass('year')).toBe(true);
    expect(isPass('lifetime')).toBe(false);
    expect(isPass('toString')).toBe(false);
  });
});

describe('kashierConfig', () => {
  const env = { KASHIER_MERCHANT_ID: 'MID-1', KASHIER_SECRET_KEY: SECRET, KASHIER_API_KEY: API_KEY };
  it('stays off until all three keys are set', () => {
    expect(kashierConfig({})).toBeNull();
    expect(kashierConfig({ ...env, KASHIER_API_KEY: ' ' })).toBeNull();
  });
  it('uses the test site unless the mode is exactly live', () => {
    expect(kashierConfig(env)?.live).toBe(false);
    expect(kashierConfig({ ...env, KASHIER_MODE: 'LIVE' })?.live).toBe(true);
    expect(kashierConfig({ ...env, KASHIER_MODE: 'yes' })?.live).toBe(false);
  });
});

describe('pickSessionUrl', () => {
  it('follows only an https Kashier address', () => {
    expect(pickSessionUrl({ sessionUrl: 'https://payments.kashier.io/session/abc' })).toBe('https://payments.kashier.io/session/abc');
    expect(pickSessionUrl({ data: { sessionUrl: 'https://payments.kashier.io/session/abc?mode=test' } })).toContain('kashier.io');
    expect(pickSessionUrl({ sessionUrl: 'https://evil.example/kashier.io' })).toBeNull();
    expect(pickSessionUrl({ sessionUrl: 'https://kashier.io.evil.example/x' })).toBeNull();
    expect(pickSessionUrl({ sessionUrl: 'http://payments.kashier.io/x' })).toBeNull();
    expect(pickSessionUrl({ sessionUrl: 'javascript:alert(1)' })).toBeNull();
    expect(pickSessionUrl(null)).toBeNull();
  });
});

describe('createSession', () => {
  const config = { merchantId: 'MID-1', secretKey: SECRET, apiKey: API_KEY, live: false };
  const input = { orderId: ORDER, pass: 'year' as const, language: 'ar' as const, accountId: 'acct-1', origin: 'https://maayaapp.com', now: new Date('2026-12-09T10:00:00Z') };

  it('asks Kashier for a one-time card payment in pounds, with the keys in the headers and the order number as the reference', async () => {
    const fetcher = vi.fn(async () => Response.json({ sessionUrl: 'https://payments.kashier.io/session/s1' }));
    expect(await createSession(config, input, fetcher as never)).toBe('https://payments.kashier.io/session/s1');
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://test-api.kashier.io/v3/payment/sessions');
    expect(init.headers).toMatchObject({ Authorization: SECRET, 'api-key': API_KEY });
    expect(JSON.parse(String(init.body))).toMatchObject({ merchantId: 'MID-1', order: ORDER, amount: '600.00', currency: 'EGP', type: 'one-time', allowedMethods: 'card', display: 'ar', merchantRedirect: 'https://maayaapp.com/plus/done', serverWebhook: 'https://maayaapp.com/api/plus/webhook', expireAt: '2026-12-09T11:00:00.000Z' });
  });

  it('uses the live site only in live mode', async () => {
    const fetcher = vi.fn(async () => Response.json({ sessionUrl: 'https://payments.kashier.io/session/s1' }));
    await createSession({ ...config, live: true }, input, fetcher as never);
    expect((fetcher.mock.calls[0] as unknown as [string])[0]).toBe('https://api.kashier.io/v3/payment/sessions');
  });

  it('gives nothing back when Kashier refuses, fails, or answers without a Kashier address', async () => {
    expect(await createSession(config, input, (async () => new Response('no', { status: 500 })) as never)).toBeNull();
    expect(await createSession(config, input, (async () => { throw new Error('down'); }) as never)).toBeNull();
    expect(await createSession(config, input, (async () => Response.json({ sessionUrl: 'https://evil.example/x' })) as never)).toBeNull();
  });
});

const data = (over: Record<string, unknown> = {}) => ({
  merchantOrderId: ORDER, kashierOrderId: 'K1', orderReference: 'TEST-1', transactionId: 'TX-1', status: 'SUCCESS', method: 'card', amount: 600, currency: 'EGP', channel: 'online', transactionResponseCode: '00',
  signatureKeys: ['transactionId', 'amount', 'currency', 'merchantOrderId', 'status', 'orderReference', 'method', 'channel', 'kashierOrderId', 'transactionResponseCode'],
  ...over,
});
const sign = (d: Record<string, unknown>, key = API_KEY) => createHmac('sha256', key).update(signatureText(d)!).digest('hex');

describe('webhook signature', () => {
  it('builds the text from the signed fields, sorted by name, with encoded values', () => {
    expect(signatureText({ signatureKeys: ['b', 'a'], a: 'x y', b: 2 })).toBe('a=x%20y&b=2');
    expect(signatureText({ a: 1 })).toBeNull();
    expect(signatureText({ signatureKeys: [] })).toBeNull();
  });
  it('accepts the Payment API key or the secret key, in any letter case, and nothing else', () => {
    const d = data();
    expect(verifySignature(d, sign(d), [API_KEY, SECRET])).toBe(true);
    expect(verifySignature(d, sign(d, SECRET).toUpperCase(), [API_KEY, SECRET])).toBe(true);
    expect(verifySignature(d, sign(d, 'guess'), [API_KEY, SECRET])).toBe(false);
    expect(verifySignature(d, null, [API_KEY])).toBe(false);
    expect(verifySignature(data({ amount: 1 }), sign(d), [API_KEY])).toBe(false);
  });
});

function store(order: Partial<Order> | null = {}) {
  const found: Order | null = order && { id: ORDER, accountId: 'acct-1', pass: 'year', amountMinor: 60000, currency: 'EGP', status: 'created', ...order };
  const granted = new Set<string>();
  const s = {
    findOrder: vi.fn(async () => found),
    grant: vi.fn(async (id: string) => (granted.has(id) ? false : (granted.add(id), true))),
    refund: vi.fn(async () => true),
    review: vi.fn(async () => {}),
  } satisfies WebhookStore;
  return s;
}
const hook = (s: WebhookStore, d: Record<string, unknown>, event = 'pay', signature: string | null = sign(d)) =>
  handleWebhook(new Request('https://maayaapp.com/api/plus/webhook', { method: 'POST', headers: signature ? { 'x-kashier-signature': signature } : {}, body: JSON.stringify({ event, data: d }) }), { store: s, keys: [API_KEY, SECRET] });

describe('handleWebhook', () => {
  it('grants Plus for a signed, successful payment of the right amount, and says done', async () => {
    const s = store();
    const response = await hook(s, data());
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
    expect(s.grant).toHaveBeenCalledWith(ORDER, 'TX-1');
  });

  it('says "already done" (409) when the same payment arrives twice, and grants once', async () => {
    const s = store();
    expect((await hook(s, data())).status).toBe(200);
    expect((await hook(s, data())).status).toBe(409);
  });

  it('rejects a message with no signature or a wrong one, and grants nothing', async () => {
    const s = store();
    expect((await hook(s, data(), 'pay', null)).status).toBe(401);
    expect((await hook(s, data(), 'pay', sign(data(), 'wrong'))).status).toBe(401);
    expect(s.grant).not.toHaveBeenCalled();
  });

  it('rejects a signed message that does not sign the fields it must', async () => {
    const s = store();
    const d = data({ signatureKeys: ['status', 'currency'] });
    expect((await hook(s, d)).status).toBe(400);
    expect(s.grant).not.toHaveBeenCalled();
  });

  it('grants nothing for a failed payment', async () => {
    const s = store();
    expect((await hook(s, data({ status: 'FAILURE' }))).status).toBe(200);
    expect(s.grant).not.toHaveBeenCalled();
  });

  it('holds a payment of the wrong amount or currency for a person to look at', async () => {
    for (const over of [{ amount: 250 }, { currency: 'USD' }]) {
      const s = store();
      expect((await hook(s, data(over))).status).toBe(200);
      expect(s.grant).not.toHaveBeenCalled();
      expect(s.review).toHaveBeenCalledWith(ORDER);
    }
  });

  it('ignores an order that is not ours', async () => {
    const s = store(null);
    expect((await hook(s, data())).status).toBe(200);
    expect(s.grant).not.toHaveBeenCalled();
    const t = store();
    expect((await hook(t, data({ merchantOrderId: 'not-a-uuid', orderReference: 'x' }))).status).toBe(200);
    expect(t.findOrder).not.toHaveBeenCalled();
  });

  it('takes the time back on a refund', async () => {
    const s = store({ status: 'paid' });
    expect((await hook(s, data(), 'refund')).status).toBe(200);
    expect(s.refund).toHaveBeenCalledWith(ORDER);
  });

  it('refuses a body that is not JSON or is too large', async () => {
    const s = store();
    const raw = (body: string) => handleWebhook(new Request('https://maayaapp.com/x', { method: 'POST', body }), { store: s, keys: [API_KEY] });
    expect((await raw('nope')).status).toBe(400);
    expect((await raw('x'.repeat(30_000))).status).toBe(413);
  });
});

describe('handleCheckout', () => {
  const deps = (over: Record<string, unknown> = {}) => ({
    enabled: true, allow: () => true,
    accountOf: vi.fn(async (token: string) => (token === 'good' ? 'acct-1' : null)),
    createOrder: vi.fn(async () => ORDER),
    createSession: vi.fn(async () => 'https://payments.kashier.io/session/s1'),
    ...over,
  });
  const call = (d: ReturnType<typeof deps>, body: unknown, token: string | null = 'good') =>
    handleCheckout(new Request('https://maayaapp.com/api/plus/checkout', { method: 'POST', headers: token ? { authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) }), d);

  it('creates an order for the signed-in person and returns the payment page', async () => {
    const d = deps();
    const response = await call(d, { pass: 'month', language: 'en' });
    expect(await response.json()).toEqual({ url: 'https://payments.kashier.io/session/s1' });
    expect(d.createOrder).toHaveBeenCalledWith('acct-1', 'month');
    expect(d.createSession).toHaveBeenCalledWith({ orderId: ORDER, pass: 'month', language: 'en', accountId: 'acct-1' });
  });

  it('is not available until payments are set up', async () => {
    expect((await call(deps({ enabled: false }), { pass: 'month', language: 'en' })).status).toBe(503);
  });

  it('needs a valid sign-in', async () => {
    expect((await call(deps(), { pass: 'month', language: 'en' }, null)).status).toBe(401);
    const d = deps();
    expect((await call(d, { pass: 'month', language: 'en' }, 'forged')).status).toBe(401);
    expect(d.createOrder).not.toHaveBeenCalled();
  });

  it('refuses a pass or language it does not sell, so the price can never come from the caller', async () => {
    const d = deps();
    expect((await call(d, { pass: 'free', language: 'en' })).status).toBe(400);
    expect((await call(d, { pass: 'year', language: 'fr' })).status).toBe(400);
    expect((await call(d, { pass: 'year', language: 'en', amount: 1 })).status).toBe(200);
    expect(d.createSession).toHaveBeenCalledWith(expect.not.objectContaining({ amount: 1 }));
  });

  it('is rate limited, and reports a payment page it could not open', async () => {
    expect((await call(deps({ allow: () => false }), { pass: 'month', language: 'en' })).status).toBe(429);
    expect((await call(deps({ createSession: vi.fn(async () => null) }), { pass: 'month', language: 'en' })).status).toBe(502);
  });
});

describe('who may use the AI model', () => {
  const req = (token?: string) => new Request('https://maayaapp.com/api/agent', { method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9', ...(token ? { authorization: `Bearer ${token}` } : {}) } });
  it('uses the account answer for a signed-in caller', async () => {
    const anonymous = vi.fn(async () => true);
    const access = createModelAccess({ account: async token => (token === 'plus' ? 'plus' : token === 'used' ? 'limit' : null), anonymous });
    expect(await access(req('plus'))).toBe('plus');
    expect(await access(req('used'))).toBe('limit');
    expect(anonymous).not.toHaveBeenCalled();
  });
  it('passes on a story credit that was spent, without asking the signed-out allowance', async () => {
    const anonymous = vi.fn(async () => true);
    const access = createModelAccess({ account: async () => 'credit', anonymous });
    expect(await access(req('earned'))).toBe('credit');
    expect(anonymous).not.toHaveBeenCalled();
  });
  it('reads the database answer: the four known words pass, anything else counts as a free question', () => {
    for (const word of ['plus', 'free', 'credit', 'limit']) expect(accessFromAnswer(word)).toBe(word);
    for (const odd of [null, undefined, 'Credit', 'unlimited', 3, {}]) expect(accessFromAnswer(odd)).toBe('free');
  });
  it('treats a bad token like a signed-out caller, who gets the shared-address allowance', async () => {
    const access = createModelAccess({ account: async () => null, anonymous: async caller => caller.ip === '9.9.9.9' && caller.device === null });
    expect(await access(req('forged'))).toBe('free');
    expect(await access(req())).toBe('free');
    expect(await createModelAccess({ account: async () => null, anonymous: async () => false })(req())).toBe('limit');
  });
  it('counts a signed-out caller by the device code the app sends, and ignores a code that is not one', async () => {
    const anonymous = vi.fn(async () => true);
    const access = createModelAccess({ account: async () => null, anonymous });
    const withCode = (code: string) => new Request('https://maayaapp.com/api/agent', { method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9', 'x-maaya-device': code } });
    await access(withCode('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'));
    expect(anonymous).toHaveBeenLastCalledWith({ ip: '9.9.9.9', device: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d' });
    await access(withCode('short'));
    expect(anonymous).toHaveBeenLastCalledWith({ ip: '9.9.9.9', device: null });
    await access(withCode('x'.repeat(16) + ' ; drop'));
    expect(anonymous).toHaveBeenLastCalledWith({ ip: '9.9.9.9', device: null });
  });
  it('reads the free allowance from the settings, one a day unless told otherwise', () => {
    expect(signedOutPerDay({ AI_FREE_PER_DAY: '3' })).toBe(1);
    expect(signedOutPerDay({ AI_FREE_PER_DAY: '3', AI_FREE_SIGNED_OUT_PER_DAY: '2' })).toBe(2);
    expect(signedOutPerDay({ AI_FREE_PER_DAY: '3', AI_FREE_SIGNED_OUT_PER_DAY: '9' })).toBe(3);
    expect(signedOutPerDay({ AI_FREE_PER_DAY: '3', AI_FREE_SIGNED_OUT_PER_DAY: '0' })).toBe(0);
    expect(signedOutPerDay({ AI_FREE_PER_DAY: 'unlimited' })).toBe('unlimited');
    expect(signedOutPerDay({ AI_FREE_PER_DAY: '0' })).toBe(0);
    expect(freePerDay({})).toBe(1);
    expect(freePerDay({ AI_FREE_PER_DAY: '3' })).toBe(3);
    expect(freePerDay({ AI_FREE_PER_DAY: '0' })).toBe(0);
    expect(freePerDay({ AI_FREE_PER_DAY: 'unlimited' })).toBe('unlimited');
    expect(freePerDay({ AI_FREE_PER_DAY: '-4' })).toBe(1);
    expect(freePerDay({ AI_FREE_PER_DAY: 'lots' })).toBe(1);
  });
});

describe('one phone that has used its free answer does not use up everyone else on the same network', () => {
  // Mobile networks put many people behind one address.
  const from = (device: string) => new Request('https://maayaapp.com/api/agent', { method: 'POST', headers: { 'x-forwarded-for': '8.8.4.4', 'x-maaya-device': device } });
  const first = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const second = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  it('keeps the website’s full answer for the next person', async () => {
    const freeToday = freeFullAnswerFromEnv({});
    expect(await freeToday(from(first))).toBe(true);
    for (let again = 0; again < 25; again++) expect(await freeToday(from(first))).toBe(false);
    expect(await freeToday(from(second))).toBe(true);
  });
  it('keeps the free question for the next person', async () => {
    const access = modelAccessFromEnv({ NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-long-enough-to-pass', AI_FREE_PER_DAY: '1' });
    expect(await access(from(first))).toBe('free');
    for (let again = 0; again < 25; again++) expect(await access(from(first))).toBe('limit');
    expect(await access(from(second))).toBe('free');
  });
});

describe('the AI endpoint with the daily limit', () => {
  const post = new Request('http://localhost/api/agent', { method: 'POST', body: JSON.stringify({ question: 'How do I do a remote power of attorney for cases?', language: 'en', audience: null }) });
  it('shows the checked passages and never calls the model once the free question is used', async () => {
    const complete = vi.fn(async () => ({ text: 'x', refused: false }));
    const body = await (await handleAgentRequest(post.clone(), { allow: () => true, complete, access: async () => 'limit' })).json();
    expect(body).toMatchObject({ kind: 'sources-only', reason: 'free-limit' });
    expect(body.passages.length).toBeGreaterThan(0);
    expect(complete).not.toHaveBeenCalled();
  });
  it('calls the model for Plus, for a free question and for a story credit', async () => {
    for (const access of ['plus', 'free', 'credit'] as const) {
      const complete = vi.fn(async () => ({ text: 'x', refused: false }));
      await handleAgentRequest(post.clone(), { allow: () => true, complete, access: async () => access });
      expect(complete).toHaveBeenCalledTimes(1);
    }
  });
  it('does not ask for access when no model would run', async () => {
    const access = vi.fn(async () => 'free' as const);
    await handleAgentRequest(post.clone(), { allow: () => true, access });
    expect(access).not.toHaveBeenCalled();
  });
});
