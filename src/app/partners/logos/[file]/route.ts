import { LOGO_TYPES, logoUrl } from '@/features/partners/source';

export const dynamic = 'force-dynamic';

/**
 * A partner logo uploaded to the partner-logos bucket, passed on from our own address so the page's
 * Content-Security-Policy needs no other site. It is only ever an image: an SVG opened on its own cannot run
 * anything (sandbox, no scripts), and the type is never guessed.
 */
export async function GET(_request: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const url = logoUrl(file);
  if (!url) return new Response(null, { status: 404 });
  let upstream: Response;
  try { upstream = await fetch(url, { cache: 'no-store' }); } catch { return new Response(null, { status: 502 }); }
  if (!upstream.ok) return new Response(null, { status: 404 });
  const body = await upstream.arrayBuffer();
  if (body.byteLength > 512_000) return new Response(null, { status: 404 });
  return new Response(body, {
    headers: {
      'Content-Type': LOGO_TYPES[file.split('.').pop() ?? ''] ?? 'application/octet-stream',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
