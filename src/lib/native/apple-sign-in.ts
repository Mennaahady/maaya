import { isNative } from './platform';

type AppleSignInPlugin = {
  authorize(options: { nonce: string }): Promise<{ identityToken: string; givenName?: string | null; familyName?: string | null }>;
};

export type AppleSheet =
  | { ok: true; token: string; nonce: string; name?: { givenName?: string; familyName?: string } }
  | { ok: false; reason: 'cancelled' | 'unavailable' | 'failed' };

let plugin: AppleSignInPlugin | null = null;

/** A fresh random value. The phone's sheet hashes it for Apple; Supabase checks the hash in the token against this raw value. */
function newNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Sign in with Apple through the iPhone's own sheet (Face ID), not Apple's web page in a browser sheet.
 * Only in the iPhone app. Anywhere else it says 'unavailable' and the caller keeps the browser sheet.
 * The sheet is a small plugin inside the app (ios/App/App/MaayaAppleSignIn.swift).
 */
export async function appleSheet(): Promise<AppleSheet> {
  if (!isNative()) return { ok: false, reason: 'unavailable' };
  try {
    const { Capacitor, registerPlugin } = await import('@capacitor/core');
    if (Capacitor.getPlatform() !== 'ios') return { ok: false, reason: 'unavailable' };
    plugin ??= registerPlugin<AppleSignInPlugin>('MaayaAppleSignIn');
    const nonce = newNonce();
    const result = await plugin.authorize({ nonce });
    if (!result.identityToken) return { ok: false, reason: 'failed' };
    const givenName = result.givenName?.trim() || undefined;
    const familyName = result.familyName?.trim() || undefined;
    return { ok: true, token: result.identityToken, nonce, ...(givenName || familyName ? { name: { givenName, familyName } } : {}) };
  } catch (error) {
    // Closing the sheet is a choice, not an error. Anything else (no plugin in this build, Apple refusing) falls back to the browser sheet.
    const code = (error as { code?: string } | null)?.code;
    return { ok: false, reason: code === 'canceled' ? 'cancelled' : 'failed' };
  }
}
