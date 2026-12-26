import { kashierConfig } from '@/features/plus/kashier';
import { plusEnabled, serviceClient, supabaseStore } from '@/features/plus/server';
import { handleWebhook } from '@/features/plus/webhook';

export async function POST(request: Request) {
  const client = serviceClient();
  const config = kashierConfig();
  // Not set up: say so with a status Kashier will try again on, so nothing paid is lost.
  if (!plusEnabled() || !client || !config) return new Response(null, { status: 503 });
  try {
    return await handleWebhook(request, { store: supabaseStore(client), keys: [config.apiKey, config.secretKey] });
  } catch {
    return new Response(null, { status: 500 });
  }
}
