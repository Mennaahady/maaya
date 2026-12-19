/**
 * The address the app's server routes live at. On the website it is empty, so calls go to the same site.
 * In the bundled store app the pages come from the phone, so calls must name the deployed website.
 */
export function parseApiBase(value: string | undefined): string {
  if (!value?.trim()) return '';
  let parsed: URL;
  try { parsed = new URL(value.trim()); } catch { return ''; }
  const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) return '';
  return parsed.origin;
}

/** Next.js only inlines NEXT_PUBLIC_ variables written out in full, so the name is literal here. */
export const apiBase = (): string => parseApiBase(process.env.NEXT_PUBLIC_API_BASE);

/** `/api/agent` on the website, or the full address in the store app. */
export function apiUrl(path: string, base: string = apiBase()): string {
  return base ? `${base}${path}` : path;
}
