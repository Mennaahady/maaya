/**
 * The bundled store app loads its pages from the phone, so its calls to our server are cross-origin. These
 * are the only origins allowed to make them. `capacitor://localhost` is the iOS app, and `https://localhost`
 * is the Android app (Capacitor's default). Set CORS_EXTRA_ORIGINS (comma separated) for a staging site.
 */
export const APP_ORIGINS = ['capacitor://localhost', 'https://localhost'];

export function allowedOrigins(extra: string | undefined = process.env.CORS_EXTRA_ORIGINS): string[] {
  const more = (extra ?? '').split(',').map(origin => origin.trim()).filter(origin => /^https:\/\/[^/\s]+$/.test(origin));
  return [...APP_ORIGINS, ...more];
}

/** The headers for a request from `origin`, or none when that origin is not allowed. */
export function corsHeaders(origin: string | null, extra?: string): Record<string, string> {
  if (!origin || !allowedOrigins(extra).includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Maaya-Device',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

/** Add the headers to a response. Requests from the website itself carry no Origin and are left alone. */
export function withCors(response: Response, request: Request, extra?: string): Response {
  const headers = corsHeaders(request.headers.get('origin'), extra);
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  return response;
}

/** The answer to the browser's check before a cross-origin call. 403 for an origin we do not know. */
export function preflight(request: Request, extra?: string): Response {
  const headers = corsHeaders(request.headers.get('origin'), extra);
  return Object.keys(headers).length > 0 ? new Response(null, { status: 204, headers }) : new Response(null, { status: 403 });
}
