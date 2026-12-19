import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { parseBackendConfig } from '@/infrastructure/backend/config';
import { siteUrl } from '@/shared/site';
import { kashierConfig } from './kashier';
import { CURRENCY, PASSES, isPass, type PassId } from './passes';
import type { Order, WebhookStore } from './webhook';

type Env = Record<string, string | undefined>;

/** Plus can be sold only when the payment keys, the database key and the website's address are all set. */
export function plusEnabled(env: Env = process.env): boolean {
  return Boolean(kashierConfig(env) && env.SUPABASE_SERVICE_ROLE_KEY?.trim() && parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY) && siteUrl(env));
}

/** The database as the server, with the service key. It never leaves the server and is used only for orders and passes. */
export function serviceClient(env: Env = process.env): SupabaseClient | null {
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return config && key ? createClient(config.url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

export function supabaseStore(client: SupabaseClient): WebhookStore & { createOrder(accountId: string, pass: PassId): Promise<string | null>; accountOf(token: string): Promise<string | null> } {
  return {
    async findOrder(id) {
      const { data } = await client.from('plus_orders').select('id, account_id, pass, amount_minor, currency, status').eq('id', id).maybeSingle();
      if (!data || !isPass(data.pass)) return null;
      const order: Order = { id: data.id, accountId: data.account_id, pass: data.pass, amountMinor: data.amount_minor, currency: data.currency, status: data.status };
      return order;
    },
    async grant(orderId, transactionId) {
      const { data, error } = await client.rpc('grant_plus', { p_order: orderId, p_transaction: transactionId });
      if (error) throw new Error('grant failed');
      return data === true;
    },
    async refund(orderId) {
      const { data, error } = await client.rpc('refund_plus', { p_order: orderId });
      if (error) throw new Error('refund failed');
      return data === true;
    },
    async review(orderId) {
      await client.from('plus_orders').update({ status: 'review' }).eq('id', orderId).eq('status', 'created');
    },
    async createOrder(accountId, pass) {
      const { data, error } = await client.from('plus_orders').insert({ account_id: accountId, pass, amount_minor: PASSES[pass].minor, currency: CURRENCY }).select('id').single();
      if (error) console.error('[plus] order not saved', error.code, error.message.slice(0, 200));
      return error ? null : (data?.id as string);
    },
    async accountOf(token) {
      const { data, error } = await client.auth.getUser(token);
      return error ? null : (data.user?.id ?? null);
    },
  };
}
