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
  /** Uses a promo code for the signed-in person: days of Plus, once each. */
  redeemPromo(code: string): Promise<Result<PromoResult>>;
};

export const PROMO_RESULTS = ['ok', 'used-up', 'already', 'invalid', 'signed-out'] as const;
export type PromoResult = (typeof PROMO_RESULTS)[number];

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
    async redeemPromo(code) {
      try {
        const { data, error } = await client.rpc('redeem_promo', { p_code: code.slice(0, 40) });
        const result = PROMO_RESULTS.find(known => known === data);
        return error || !result ? { ok: false, reason: 'failed' } : { ok: true, value: result };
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
