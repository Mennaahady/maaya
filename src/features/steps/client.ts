import { apiUrl } from '@/infrastructure/http/api-base';
import type { Procedure } from '@/knowledge/procedures/types';

export type FullResult = { ok: true; procedure: Procedure } | { ok: false; reason: 'no-plus' | 'stale' | 'failed' };

/** Asks the server for one service in full. Anything that is not a clear "no Plus" is a failure to try again. */
export async function fetchFullProcedure(id: string, token: string, fetcher: typeof fetch = fetch): Promise<FullResult> {
  try {
    const response = await fetcher(apiUrl(`/api/steps?id=${encodeURIComponent(id)}`), { headers: { Authorization: `Bearer ${token}` } });
    // 401 is a sign-in that was not accepted, which says nothing about Plus: it is a failure to try again.
    if (response.status === 403) return { ok: false, reason: 'no-plus' };
    if (response.status === 409) return { ok: false, reason: 'stale' };
    if (!response.ok) return { ok: false, reason: 'failed' };
    const { procedure } = (await response.json()) as { procedure?: Procedure };
    return procedure?.id === id && Array.isArray(procedure.steps) ? { ok: true, procedure } : { ok: false, reason: 'failed' };
  } catch { return { ok: false, reason: 'failed' }; }
}
