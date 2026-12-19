import { preflight, withCors } from '@/infrastructure/http/cors';
import { rateLimiterFromEnv } from '@/infrastructure/http/rate-limit';
import { siteUrl } from '@/shared/site';
import { handleCheckout } from '@/features/plus/checkout';
import { createSession, kashierConfig } from '@/features/plus/kashier';
import { plusEnabled, serviceClient, supabaseStore } from '@/features/plus/server';

// Starting a payment is rare. 5 a minute for each caller is plenty.
const allow = rateLimiterFromEnv('plus-checkout', 5, 500, 'PLUS_CHECKOUT_DAILY_LIMIT');

export async function POST(request: Request) {
  const client = serviceClient();
  const config = kashierConfig();
  const origin = siteUrl();
  const store = client ? supabaseStore(client) : null;
  const response = await handleCheckout(request, {
    enabled: plusEnabled() && Boolean(store && config && origin),
    allow,
    accountOf: token => store!.accountOf(token),
    createOrder: (accountId, pass) => store!.createOrder(accountId, pass),
    createSession: input => createSession(config!, { ...input, origin: origin! }),
  });
  return withCors(response, request);
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
