import { preflight, withCors } from '@/lib/http/cors';
import { rateLimiterFromEnv } from '@/lib/http/rate-limit';
import { PARTNERS } from '@/lib/partners/partners';
import { handlePartnerTap } from '@/lib/partners/taps';
import { serviceClient } from '@/lib/plus/server';

// One person taps a card a few times at most. 20 a minute for each caller, and a daily cap so nobody can pad the counts much.
const allow = rateLimiterFromEnv('partner-tap', 20, 20000, 'PARTNER_TAP_DAILY_LIMIT');
const listed = new Set(PARTNERS.map(partner => partner.id));

export async function POST(request: Request) {
  const client = serviceClient();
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
