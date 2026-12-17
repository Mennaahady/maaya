import { livePartners } from '@/features/partners/source';

// Read at request time: the owner changes partners in the database, not in the code.
export const dynamic = 'force-dynamic';

/** The live partner list. The website and the store apps read it here; a change shows within a few minutes. */
export async function GET() {
  const partners = await livePartners();
  return Response.json({ version: 1, partners }, {
    headers: {
      // The apps are another origin: next.config.ts lets them read it.
      'Cache-Control': 'public, max-age=60, s-maxage=120, stale-while-revalidate=600',
    },
  });
}
