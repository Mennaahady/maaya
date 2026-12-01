import { createComplete } from '@/lib/agent/anthropic';
import { createLimiter, handleAgentRequest } from '@/lib/agent/handler';

const allow = createLimiter(10, 60_000);

export async function POST(request: Request) {
  return handleAgentRequest(request, { complete: createComplete(), allow });
}
