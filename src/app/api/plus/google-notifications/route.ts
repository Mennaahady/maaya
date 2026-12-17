import { serviceClient } from '@/features/plus/server';
import { handleGoogleNotification } from '@/features/plus/store/purchase';
import { googleNotificationSecret, purchaseStore } from '@/features/plus/store/server';

// The push address for the Pub/Sub subscription Play Console sends refunds to: https://<your site>/api/plus/google-notifications?token=<GOOGLE_PLAY_NOTIFICATION_TOKEN>
export async function POST(request: Request) {
  const client = serviceClient();
  if (!client) return new Response(null, { status: 503 });
  try {
    return await handleGoogleNotification(request, { store: purchaseStore(client), secret: googleNotificationSecret() });
  } catch {
    return new Response(null, { status: 500 });
  }
}
