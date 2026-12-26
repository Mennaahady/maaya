import { OVERPASS_URLS } from '@/features/places/overpass';

/** Google's sign-in button: its script, its styles, and the frame and requests it makes, all under this path. */
export const GOOGLE_SIGN_IN = 'https://accounts.google.com/gsi/';

/** Where the map pictures come from. Also named in the privacy policy, and a test keeps the two in step. */
export const TILE_ORIGIN = 'https://tile.openstreetmap.org';

export type CspOptions = {
  nonce: string;
  /** Development needs eval for React's error stacks. Production does not. */
  dev?: boolean;
  /** The Supabase address, so the page may talk to it. Omitted while accounts are switched off. */
  supabaseUrl?: string;
  /** Ask the browser to upgrade plain http requests. Left off on localhost, which is plain http. */
  upgradeInsecure?: boolean;
};

const origin = (url: string) => new URL(url).origin;

/**
 * The Content-Security-Policy for the website. Scripts run only with this request's nonce (and what those
 * scripts load), styles only from our own files or with the nonce, and the page may talk only to itself,
 * Supabase, the OpenStreetMap servers it uses and Google's sign-in button. If a stray piece of script or an injected style ever gets
 * into a page, the browser refuses to run it.
 */
export function buildCsp({ nonce, dev = false, supabaseUrl, upgradeInsecure = false }: CspOptions): string {
  const connect = ["'self'", ...(supabaseUrl ? [origin(supabaseUrl)] : []), ...OVERPASS_URLS.map(origin), GOOGLE_SIGN_IN];
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${GOOGLE_SIGN_IN}client${dev ? " 'unsafe-eval'" : ''}`,
    // Style attributes are not allowed anywhere: nothing in the app writes one.
    `style-src 'self' 'nonce-${nonce}' ${GOOGLE_SIGN_IN}style${dev ? " 'unsafe-inline'" : ''}`,
    `img-src 'self' data: blob: ${TILE_ORIGIN}`,
    "font-src 'self' data:",
    `connect-src ${connect.join(' ')}`,
    `frame-src ${GOOGLE_SIGN_IN}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(upgradeInsecure ? ['upgrade-insecure-requests'] : []),
  ];
  return directives.join('; ');
}

/** A fresh, unpredictable value for each request. */
export function newNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString('base64');
}
