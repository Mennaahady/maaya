import type { SupabaseClient } from '@supabase/supabase-js';
import type { GrantResult, PurchaseStore } from './purchase';

type Env = Record<string, string | undefined>;

/** Test purchases (Apple sandbox and TestFlight, Google licence testers) are accepted unless STORE_ALLOW_TEST_PURCHASES is exactly "false". The stores' own review needs them. */
export const allowTestPurchases = (env: Env = process.env): boolean => env.STORE_ALLOW_TEST_PURCHASES?.trim().toLowerCase() !== 'false';

/** The secret in the Google notification address, or null while unset (the route then says it is not available). */
export const googleNotificationSecret = (env: Env = process.env): string | null => {
  const value = env.GOOGLE_PLAY_NOTIFICATION_TOKEN?.trim();
  return value && value.length >= 16 ? value : null;
};

const RESULTS: GrantResult[] = ['granted', 'already', 'refunded', 'other-account', 'no-account', 'invalid'];

export function purchaseStore(client: SupabaseClient): PurchaseStore {
  return {
    async grant(input) {
      const { data, error } = await client.rpc('grant_store_pass', {
        p_store: input.store, p_transaction: input.transactionId, p_account: input.accountId, p_product: input.productId, p_pass: input.pass, p_token: input.token, p_test: input.test,
      });
      if (error) throw new Error('grant failed');
      return RESULTS.includes(data as GrantResult) ? (data as GrantResult) : 'invalid';
    },
    async refund(store, transactionId) {
      const { data, error } = await client.rpc('refund_store_pass', { p_store: store, p_transaction: transactionId });
      if (error) throw new Error('refund failed');
      return data === true;
    },
  };
}
