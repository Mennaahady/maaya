import { catalog } from '@/lib/procedures/catalog';
import { buildHealth } from '@/lib/ops/health';

// Read at request time: the answer changes as days pass.
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json(buildHealth(catalog), { headers: { 'Cache-Control': 'no-store' } });
}
