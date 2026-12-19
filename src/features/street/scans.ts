import type { Allow } from '@/infrastructure/http/rate-limit';

/**
 * The QR codes on printed pieces and in shared messages. A code is a piece and a number, such as `card-3`:
 * the number is the shop or group it was given to. Scans are counted by code. Nothing about the person is kept.
 */

/** The pieces that open one service: each strip of the tear-off poster. */
export const STRIPS: Record<string, string> = {
  id: 'national-id-renew',
  pass: 'passport-new',
  rokhsa: 'driving-licence-renew',
  kahraba: 'electricity-new-connection',
  net: 'home-internet-new',
};
/** The pieces that open the home screen: the counter card, and a link sent in a message or a post. */
const HOME_PIECES = ['card', 'link'];

export function parseScanCode(code: string): string | null {
  const match = /^([a-z]+)-([1-9]|[1-4][0-9])$/.exec(code);
  if (!match) return null;
  return HOME_PIECES.includes(match[1]) || Object.hasOwn(STRIPS, match[1]) ? code : null;
}

export type ScanDeps = {
  allow: Allow;
  /** Adds one to the count. A no-op when the database is not set up. */
  count(code: string): Promise<void>;
};

/** Counts one scan and sends the person on. They are sent on whatever happens to the count. */
export async function handleScan(code: string, request: Request, deps: ScanDeps): Promise<Response> {
  const to = (path: string) => new Response(null, {
    status: 302,
    headers: { Location: new URL(path, request.url).toString(), 'Cache-Control': 'no-store' },
  });
  const known = parseScanCode(code);
  if (!known) return to('/');
  const caller = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  try {
    if (await deps.allow(caller)) await deps.count(known);
  } catch { /* A lost count is not worth keeping someone waiting. */ }
  const open = STRIPS[known.split('-')[0]];
  return to(open ? `/?scan=1&open=${open}` : '/?scan=1');
}
