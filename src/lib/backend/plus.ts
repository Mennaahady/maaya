import type { SupabaseClient } from '@supabase/supabase-js';
import type { Result } from './people';

/** What the app asks the server about Plus. */
export type PlusApi = {
  /** The sign-in token the server routes check, or null when signed out. Never shown or stored by the app. */
  accessToken(): Promise<string | null>;
  /** When this person's Plus ends, or null if they have none. */
  plusUntil(): Promise<Result<string | null>>;
};

export function createSupabasePlus(client: SupabaseClient): PlusApi {
  return {
    async accessToken() {
      try {
        const { data, error } = await client.auth.getSession();
        return error ? null : (data.session?.access_token ?? null);
      } catch { return null; }
    },
    async plusUntil() {
      try {
        const { data, error } = await client.rpc('plus_until');
        if (error) return { ok: false, reason: 'failed' };
        return { ok: true, value: typeof data === 'string' ? data : null };
      } catch { return { ok: false, reason: 'failed' }; }
    },
  };
}
