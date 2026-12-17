import { apiUrl } from '@/infrastructure/http/api-base';
import type { Tap } from './taps';

/**
 * Tells the server a partner card was tapped, and never waits or fails. A beacon is sent even as the page
 * leaves for the website or the phone app opens. The body is text/plain so the store app's cross-origin call
 * needs no preflight, which a beacon cannot make.
 */
export function sendTap(tap: Tap, nav: Pick<Navigator, 'sendBeacon'> | undefined = globalThis.navigator, fetcher: typeof fetch = fetch): void {
  const url = apiUrl('/api/partner-tap');
  const body = JSON.stringify(tap);
  try {
    if (nav?.sendBeacon?.(url, new Blob([body], { type: 'text/plain' }))) return;
  } catch { /* Fall through to fetch. */ }
  try {
    fetcher(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
  } catch { /* A lost tap only means one fewer in the count. */ }
}
