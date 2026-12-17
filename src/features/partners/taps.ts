import type { Allow } from '@/infrastructure/http/rate-limit';

/**
 * Taps on a partner card, counted so Ma'aya has its own figure to set beside a partner's monthly statement.
 * A tap says which partner, which button and where the card was shown. Nothing about the person is kept.
 */
export const TAP_BUTTONS = ['call', 'website'] as const;
export type TapButton = typeof TAP_BUTTONS[number];
/** Where the card was shown: the Partners screen, or under an AI answer. */
export const TAP_PLACES = ['partners', 'answer'] as const;
export type TapPlace = typeof TAP_PLACES[number];
export type Tap = { partner: string; button: TapButton; place: TapPlace };

const MAX_BODY = 1024;
const isButton = (value: unknown): value is TapButton => (TAP_BUTTONS as readonly unknown[]).includes(value);
const isPlace = (value: unknown): value is TapPlace => (TAP_PLACES as readonly unknown[]).includes(value);

/** The tap in a request body, or null when it is not one, or names a partner that is not listed. */
export function parseTap(text: string, listed: ReadonlySet<string>): Tap | null {
  if (text.length === 0 || text.length > MAX_BODY) return null;
  let value: unknown;
  try { value = JSON.parse(text); } catch { return null; }
  if (typeof value !== 'object' || value === null) return null;
  const { partner, button, place } = value as Record<string, unknown>;
  if (typeof partner !== 'string' || !listed.has(partner) || !isButton(button) || !isPlace(place)) return null;
  return { partner, button, place };
}

export type TapDeps = {
  allow: Allow;
  /** The ids of the partners the app lists. A tap on any other id is not counted. */
  listed: ReadonlySet<string>;
  /** Adds one to the count. A no-op when the database is not set up. */
  count(tap: Tap): Promise<void>;
};

/**
 * Counts one tap. The answer is always the same empty 204, whatever happened, so it tells a caller nothing
 * and the card never has anything to wait for or show. The body is read as text: the card sends it as
 * text/plain so the store app's cross-origin beacon needs no preflight.
 */
export async function handlePartnerTap(request: Request, deps: TapDeps): Promise<Response> {
  const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  let text: string;
  try { text = await request.text(); } catch { return done(); }
  const tap = parseTap(text, deps.listed);
  if (!tap) return done();
  // Only a real tap spends the limit, so junk cannot use up the daily cap and push real taps out of the count.
  const caller = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!(await deps.allow(caller))) return done();
  try { await deps.count(tap); } catch { /* A lost tap is not worth an error: the count is a check, not a bill. */ }
  return done();
}
