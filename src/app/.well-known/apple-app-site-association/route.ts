import { appleSiteAssociation } from '@/infrastructure/http/app-links';

export const dynamic = 'force-dynamic';

export function GET() {
  const body = appleSiteAssociation();
  return body ? Response.json(body) : new Response('Not found', { status: 404 });
}
