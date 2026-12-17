import { createClient } from '@supabase/supabase-js';
import { isNative, NATIVE_AUTH_REDIRECT } from '@/infrastructure/native/platform';
import { openExternal } from '@/infrastructure/native/browser';
import { createSupabaseBackend, type Backend } from './backend';
import { browserBackendConfig } from './config';

let cached: Backend | null | undefined;

/**
 * The server connection, or null while the backend is switched off (no keys). Created once.
 * In the store apps sign-in uses PKCE and returns through maaya://auth, so no session ever travels in a web address.
 */
export function getBackend(): Backend | null {
  if (cached !== undefined) return cached;
  const config = browserBackendConfig();
  if (!config) { cached = null; return cached; }
  const native = isNative();
  const client = createClient(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: !native, flowType: native ? 'pkce' : 'implicit' },
  });
  cached = createSupabaseBackend(client, native ? { redirect: NATIVE_AUTH_REDIRECT, open: openExternal } : undefined);
  return cached;
}
