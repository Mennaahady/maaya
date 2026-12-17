'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { Procedure } from '@/knowledge/procedures/types';
import { fetchFullProcedure, type FullResult } from '@/features/steps/client';

export type FullState = 'open' | 'loading' | 'full' | 'locked' | 'failed' | 'stale';

/**
 * The service a screen should draw. A locked preview is swapped for the full one when the signed-in person has Plus.
 * What was fetched is kept in memory only, and dropped when they sign out. A refusal or a failure is kept only
 * while the same service is on the same screen, so coming back from paying asks again.
 */
export function useFullProcedure(procedure: Procedure | null, backend: Backend | null, signedIn: boolean, screen: string): { procedure: Procedure | null; state: FullState; retry: () => void } {
  const [fetched, setFetched] = useState<Record<string, FullResult>>({});
  // Adjusted while rendering, so nothing of the last account is drawn even once.
  const [wasSignedIn, setWasSignedIn] = useState(signedIn);
  if (wasSignedIn !== signedIn) { setWasSignedIn(signedIn); setFetched({}); }

  const id = procedure?.locked ? procedure.id : null;
  const place = `${screen}|${id}`;
  const [lastPlace, setLastPlace] = useState(place);
  if (lastPlace !== place) {
    setLastPlace(place);
    setFetched(current => Object.fromEntries(Object.entries(current).filter(([, result]) => result.ok)));
  }
  const entry = id && signedIn ? fetched[id] : undefined;

  useEffect(() => {
    if (!id || !signedIn || !backend || entry) return;
    let alive = true;
    void (async () => {
      const token = await backend.accessToken();
      const result: FullResult = token ? await fetchFullProcedure(id, token) : { ok: false, reason: 'failed' };
      if (alive) setFetched(current => ({ ...current, [id]: result }));
    })();
    return () => { alive = false; };
  }, [id, signedIn, backend, entry]);

  const retry = useCallback(() => {
    if (id) setFetched(current => { const next = { ...current }; delete next[id]; return next; });
  }, [id]);

  if (!id) return { procedure, state: 'open', retry };
  if (!signedIn || !backend) return { procedure, state: 'locked', retry };
  if (!entry) return { procedure, state: 'loading', retry };
  if (entry.ok) return { procedure: entry.procedure, state: 'full', retry };
  return { procedure, state: entry.reason === 'no-plus' ? 'locked' : entry.reason, retry };
}
