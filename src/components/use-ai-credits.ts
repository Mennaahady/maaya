'use client';

import { useEffect, useState } from 'react';
import type { Backend } from '@/lib/backend/backend';

/**
 * The signed-in person's banked AI questions, or null while it is not known (signed out, loading, or the
 * check failed). `refreshKey` changes when the screen changes, so a balance that grew while the person
 * was away is read again.
 */
export function useAiCredits(backend: Backend | null, signedIn: boolean, refreshKey: unknown): number | null {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!backend || !signedIn) return;
    let alive = true;
    void backend.aiCredits().then(result => { if (alive) setCount(result.ok ? result.value : null); });
    return () => { alive = false; };
  }, [backend, signedIn, refreshKey]);

  return signedIn ? count : null;
}
