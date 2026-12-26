import { NATIVE_AUTH_REDIRECT } from './platform';

export type AuthLink =
  | { kind: 'code'; code: string }
  | { kind: 'tokens'; accessToken: string; refreshToken: string }
  | { kind: 'error' };

/**
 * Read the link a sign-in returns to the app with (maaya://auth?code=... or maaya://auth#access_token=...).
 * Anything that is not our address is ignored (null), so another app cannot feed the app a session.
 */
export function parseAuthLink(url: string): AuthLink | null {
  if (!url.startsWith(`${NATIVE_AUTH_REDIRECT}`)) return null;
  const rest = url.slice(NATIVE_AUTH_REDIRECT.length);
  if (rest !== '' && !/^[/?#]/.test(rest)) return null;
  const [beforeHash, hash = ''] = rest.split('#');
  const query = new URLSearchParams(beforeHash.includes('?') ? beforeHash.slice(beforeHash.indexOf('?') + 1) : '');
  const fragment = new URLSearchParams(hash);
  if (query.get('error') || fragment.get('error') || query.get('error_description') || fragment.get('error_description')) return { kind: 'error' };
  const code = query.get('code');
  if (code) return { kind: 'code', code };
  const accessToken = fragment.get('access_token');
  const refreshToken = fragment.get('refresh_token');
  if (accessToken && refreshToken) return { kind: 'tokens', accessToken, refreshToken };
  return { kind: 'error' };
}
