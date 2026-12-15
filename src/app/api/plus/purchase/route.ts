import { parseBackendConfig } from '@/lib/backend/config';
import { preflight, withCors } from '@/lib/http/cors';
import { rateLimiterFromEnv } from '@/lib/http/rate-limit';
import { serviceClient, supabaseStore } from '@/lib/plus/server';
import { checkAppleTransaction } from '@/lib/plus/store/apple';
import { acknowledgeGooglePurchase, checkGooglePurchase, googleKey } from '@/lib/plus/store/google';
import { handlePurchase } from '@/lib/plus/store/purchase';
import { allowTestPurchases, purchaseStore } from '@/lib/plus/store/server';

// A person buys a pass rarely, but the app also sends old purchases when it opens or when Restore is tapped.
const allow = rateLimiterFromEnv('plus-purchase', 20, 5000, 'PLUS_PURCHASE_DAILY_LIMIT');

export async function POST(request: Request) {
  const client = serviceClient();
  const key = googleKey();
  const allowTest = allowTestPurchases();
  const response = await handlePurchase(request, {
    enabled: Boolean(client && parseBackendConfig(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)),
    allow,
    accountOf: token => supabaseStore(client!).accountOf(token),
    store: purchaseStore(client!),
    apple: jws => checkAppleTransaction(jws, { allowTest }),
    google: key ? (productId, purchaseToken) => checkGooglePurchase(key, productId, purchaseToken, { allowTest }) : null,
    acknowledge: key ? (productId, purchaseToken) => acknowledgeGooglePurchase(key, productId, purchaseToken) : undefined,
  });
  return withCors(response, request);
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
