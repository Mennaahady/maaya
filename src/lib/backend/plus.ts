import type { SupabaseClient } from '@supabase/supabase-js';
import type { Result } from './people';

/** What the app asks the server about Plus. */
export type PlusApi = {
  /** The sign-in token the server routes check, or null when signed out. Never shown or stored by the app. */
  accessToken(): Promise<string | null>;
  /** When this person's Plus ends, or null if they have none. */
  plusUntil(): Promise<Result<string | null>>;
  /** How many extra AI questions this person has banked from stories a moderator published. */
  aiCredits(): Promise<Result<number>>;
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
    async aiCredits() {
      try {
        const { data, error } = await client.rpc('my_ai_credits');
        if (error || typeof data !== 'number' || !Number.isInteger(data) || data < 0) return { ok: false, reason: 'failed' };
        return { ok: true, value: data };
      } catch { return { ok: false, reason: 'failed' }; }
    },
  };
}
