type Env = Record<string, string | undefined>;

/** The pages worth finding from a search engine. The app's inner screens are not separate pages. */
export const PUBLIC_PAGES = ['/', '/privacy', '/terms', '/support', '/delete-account'] as const;

/** The website's own address, from SITE_URL. Null until it is set to an https address: it is never guessed. */
export function siteUrl(env: Env = process.env): string | null {
  const raw = env.SITE_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.origin : null;
  } catch { return null; }
}
