import { rateLimiterFromEnv } from '@/infrastructure/http/rate-limit';
import { serviceClient } from '@/features/plus/server';
import { handleScan } from '@/features/street/scans';

// Many phones can share one address on a mobile network, so the limit is generous. The daily cap stops padding.
const allow = rateLimiterFromEnv('flyer-scan', 30, 20000, 'FLYER_SCAN_DAILY_LIMIT');

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const client = serviceClient();
  return handleScan(code, request, {
    allow,
    async count(known) {
      if (!client) return;
      const { error } = await client.rpc('count_flyer_scan', { p_code: known });
      if (error) throw error;
    },
  });
}
