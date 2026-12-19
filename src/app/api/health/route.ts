import { catalog } from '@/knowledge/procedures/catalog';
import { buildHealth } from '@/infrastructure/ops/health';

// Read at request time: the answer changes as days pass.
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json(buildHealth(catalog), { headers: { 'Cache-Control': 'no-store' } });
}
