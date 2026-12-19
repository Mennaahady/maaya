import { serviceClient } from '@/features/plus/server';
import { handleAppleNotification } from '@/features/plus/store/purchase';
import { purchaseStore } from '@/features/plus/store/server';

// The address to give App Store Connect (App Information, App Store Server Notifications, version 2): https://<your site>/api/plus/apple-notifications
export async function POST(request: Request) {
  const client = serviceClient();
  // Not set up: say so with a status Apple will try again on.
  if (!client) return new Response(null, { status: 503 });
  try {
    return await handleAppleNotification(request, { store: purchaseStore(client) });
  } catch {
    return new Response(null, { status: 500 });
  }
}
