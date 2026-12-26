export type BackendConfig = { url: string; anonKey: string };

/**
 * The backend is off unless both values are set and look right. With them unset the app runs exactly
 * as it did before accounts existed: guidance, places and the AI summary, with nothing saved to a server.
 */
export function parseBackendConfig(url: string | undefined, anonKey: string | undefined): BackendConfig | null {
  if (!url || !anonKey) return null;
  let parsed: URL;
  try { parsed = new URL(url); } catch { return null; }
  // Plain http is allowed only for a local Supabase while developing.
  const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) return null;
  if (anonKey.trim().length < 20) return null;
  return { url: parsed.origin, anonKey: anonKey.trim() };
}

/**
 * Next.js only puts a NEXT_PUBLIC_ variable into the browser bundle when it is written out in full, so
 * these two lines must name the variables literally. The anon key is public by design: what it may do is
 * decided by the row level security rules in supabase/migrations, never by keeping it secret.
 */
export function browserBackendConfig(): BackendConfig | null {
  return parseBackendConfig(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
