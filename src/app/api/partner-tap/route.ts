import { preflight, withCors } from '@/infrastructure/http/cors';
import { rateLimiterFromEnv } from '@/infrastructure/http/rate-limit';
import { livePartners } from '@/features/partners/source';
import { handlePartnerTap } from '@/features/partners/taps';
import { serviceClient } from '@/features/plus/server';

// One person taps a card a few times at most. 20 a minute for each caller, and a daily cap so nobody can pad the counts much.
const allow = rateLimiterFromEnv('partner-tap', 20, 20000, 'PARTNER_TAP_DAILY_LIMIT');

export async function POST(request: Request) {
  const client = serviceClient();
  // Only partners listed today are counted. The list comes from the database, so a new partner counts at once.
  const listed = new Set((await livePartners()).map(partner => partner.id));
  const response = await handlePartnerTap(request, {
    allow,
    listed,
    async count(tap) {
      if (!client) return;
      const { error } = await client.rpc('count_partner_tap', { p_partner: tap.partner, p_button: tap.button, p_place: tap.place });
      if (error) throw error;
    },
  });
  return withCors(response, request);
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
