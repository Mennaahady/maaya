import { createHmac, timingSafeEqual } from 'node:crypto';
import { CURRENCY, PASSES, priceText, type PassId } from './passes';

type Env = Record<string, string | undefined>;

export type KashierConfig = { merchantId: string; secretKey: string; apiKey: string; live: boolean };

/** Null until all three keys are set. Test mode unless KASHIER_MODE is exactly "live", so a half-finished setup never takes real money. */
export function kashierConfig(env: Env = process.env): KashierConfig | null {
  const merchantId = env.KASHIER_MERCHANT_ID?.trim();
  const secretKey = env.KASHIER_SECRET_KEY?.trim();
  const apiKey = env.KASHIER_API_KEY?.trim();
  if (!merchantId || !secretKey || !apiKey) return null;
  return { merchantId, secretKey, apiKey, live: env.KASHIER_MODE?.trim().toLowerCase() === 'live' };
}

const apiBase = (config: KashierConfig) => (config.live ? 'https://api.kashier.io' : 'https://test-api.kashier.io');

export type SessionInput = { orderId: string; pass: PassId; language: 'en' | 'ar'; accountId: string; origin: string; now?: Date };

/** Kashier gives back where to send the customer. Only a Kashier address is ever followed. */
export function pickSessionUrl(reply: unknown): string | null {
  const layers = [reply, ...['data', 'body', 'response'].map(key => (reply as Record<string, unknown> | null)?.[key])];
  for (const layer of layers) {
    const url = (layer as Record<string, unknown> | null | undefined)?.sessionUrl;
    if (typeof url !== 'string') continue;
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' && (parsed.hostname === 'kashier.io' || parsed.hostname.endsWith('.kashier.io'))) return parsed.toString();
    } catch { /* not an address */ }
  }
  return null;
}

/** Starts a one-time card payment on Kashier's own page. No card number ever reaches Ma’aya, and no card is saved. */
export async function createSession(config: KashierConfig, input: SessionInput, fetcher: typeof fetch = fetch): Promise<string | null> {
  const now = input.now ?? new Date();
  const body = {
    merchantId: config.merchantId,
    order: input.orderId,
    amount: priceText(input.pass),
    currency: CURRENCY,
    type: 'one-time',
    paymentType: 'credit',
    allowedMethods: 'card',
    display: input.language,
    description: `Ma’aya Plus, ${PASSES[input.pass].label.en}`,
    merchantRedirect: `${input.origin}/plus/done`,
    serverWebhook: `${input.origin}/api/plus/webhook`,
    expireAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
    maxFailureAttempts: 3,
    interactionSource: 'ECOMMERCE',
    enable3DS: true,
    customer: { reference: input.accountId },
  };
  try {
    const response = await fetcher(`${apiBase(config)}/v3/payment/sessions`, {
      method: 'POST',
      headers: { Authorization: config.secretKey, 'api-key': config.apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const reply: unknown = await response.json().catch(() => null);
    const url = response.ok ? pickSessionUrl(reply) : null;
    // Says why, for the server log: Kashier's own answer, never a key or a card.
    if (!url) console.error('[plus] Kashier did not give a payment page', response.status, JSON.stringify(reply)?.slice(0, 300));
    return url;
  } catch (error) { console.error('[plus] Kashier could not be reached', String(error).slice(0, 200)); return null; }
}

/** The text Kashier signs: the fields named in signatureKeys, sorted by name, values URL-encoded, joined as key=value&key=value. */
export function signatureText(data: Record<string, unknown>): string | null {
  const keys = data.signatureKeys;
  if (!Array.isArray(keys) || keys.length === 0 || keys.some(key => typeof key !== 'string')) return null;
  return [...(keys as string[])].sort().map(key => `${key}=${encodeURIComponent(String(data[key] ?? ''))}`).join('&');
}

/**
 * Whether the webhook really came from Kashier. Their page says to sign with the Payment API Key, and one of
 * their samples names the secret key instead, so either is accepted. Both stay on the server.
 */
export function verifySignature(data: Record<string, unknown>, header: string | null, keys: string[]): boolean {
  const text = signatureText(data);
  const given = header?.trim().toLowerCase();
  if (!text || !given) return false;
  return keys.some(key => {
    const expected = Buffer.from(createHmac('sha256', key).update(text).digest('hex'));
    const actual = Buffer.from(given);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  });
}
