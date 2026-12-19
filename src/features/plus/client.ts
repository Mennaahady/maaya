import { apiUrl } from '@/infrastructure/http/api-base';
import type { Language } from '@/shared/i18n/direction';
import type { PassId } from './passes';

export type CheckoutResult = { ok: true; url: string } | { ok: false; reason: 'sign-in' | 'unavailable' | 'busy' };

/** Asks the server to start a payment, and returns the Kashier page to send the person to. Only an https address is followed. */
export async function startCheckout(token: string, pass: PassId, language: Language, fetcher: typeof fetch = fetch): Promise<CheckoutResult> {
  try {
    const response = await fetcher(apiUrl('/api/plus/checkout'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ pass, language }),
    });
    if (response.status === 401) return { ok: false, reason: 'sign-in' };
    if (response.status === 429) return { ok: false, reason: 'busy' };
    if (!response.ok) return { ok: false, reason: 'unavailable' };
    const { url } = (await response.json()) as { url?: unknown };
    return typeof url === 'string' && url.startsWith('https://') ? { ok: true, url } : { ok: false, reason: 'unavailable' };
  } catch { return { ok: false, reason: 'unavailable' }; }
}
