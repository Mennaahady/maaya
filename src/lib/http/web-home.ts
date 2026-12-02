type Env = Record<string, string | undefined>;

/**
 * Ma'aya is the Android and iPhone apps. The hosted website keeps only what the apps and the stores need (the
 * two server routes, the legal pages, account deletion and moderation), and its home page just points to the
 * apps. The app's own screens are built into the store apps, and shown on a developer's machine so they can be
 * worked on in a browser. WEB_APP=1 shows them on a hosted site too, for a test deployment.
 */
export function showsTheApp(env: Env = process.env): boolean {
  return env.MAAYA_NATIVE_BUILD === '1' || env.NODE_ENV !== 'production' || env.WEB_APP === '1';
}

const https = (value: string | undefined) => {
  try {
    const url = new URL(value?.trim() ?? '');
    return url.protocol === 'https:' ? url.toString() : null;
  } catch { return null; }
};

/** The store listings, once they exist. Never guessed: a button appears only for an address that is set. */
export function storeLinks(env: Env = process.env): { googlePlay: string | null; appStore: string | null } {
  return { googlePlay: https(env.GOOGLE_PLAY_URL), appStore: https(env.APP_STORE_URL) };
}
