'use client';

import { useEffect, useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';

/**
 * The signed-in person's banked AI questions, or null when there is no count to show: signed out, loading, the
 * check failed, or they have Plus and so no limit. `refreshKey` changes when the screen changes, so a balance that grew while the person
 * was away is read again.
 */
export function useAiCredits(backend: Backend | null, signedIn: boolean, refreshKey: unknown): number | null {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!backend || !signedIn) return;
    let alive = true;
    void Promise.all([backend.aiCredits(), backend.plusUntil()]).then(([credits, plus]) => {
      const unlimited = plus.ok && plus.value !== null && Date.parse(plus.value) > Date.now();
      if (alive) setCount(credits.ok && !unlimited ? credits.value : null);
    });
    return () => { alive = false; };
  }, [backend, signedIn, refreshKey]);

  return signedIn ? count : null;
}
