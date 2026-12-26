'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { deviceStore } from '@/features/journey/storage';
import { clearExpiry, EMPTY_EXPIRY, forOwner, loadExpiry, plannedAlerts, removeItem, saveExpiry, upsertItem, type Draft, type ExpiryState } from '@/features/reminders/expiry';
import { expiryAlertsSupported, syncExpiryAlerts, type AlertResult } from '@/infrastructure/native/expiry-alerts';
import type { Language } from '@/shared/i18n/direction';

const NOTHING: AlertResult = { state: 'unsupported', scheduled: [] };

/** The saved dates, and the phone kept in step with them: on opening, coming back, and every change. */
export function useExpiry(on: boolean, language: Language, owner: string | null = null) {
  const [state, setState] = useState<ExpiryState>(EMPTY_EXPIRY);
  const [alerts, setAlerts] = useState<AlertResult>(NOTHING);
  const [notSaved, setNotSaved] = useState(false);
  const current = useRef(EMPTY_EXPIRY);
  // One change to the phone at a time, so two quick edits cannot leave old alerts behind.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const sync = useCallback((next: ExpiryState, ask: boolean) => {
    queue.current = queue.current.then(async () => setAlerts(await syncExpiryAlerts(plannedAlerts(forOwner(next, owner), new Date()), language, { ask })));
    return queue.current;
  }, [language, owner]);

  useEffect(() => {
    if (!on) return;
    current.current = loadExpiry(deviceStore());
    // Read after the first render, so the server and the phone draw the same page.
    setState(current.current);
    void sync(current.current, false);
    const back = () => { if (document.visibilityState === 'visible') void sync(current.current, false); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [on, sync]);

  const change = useCallback((next: ExpiryState, ask: boolean) => {
    current.current = next;
    setState(next);
    setNotSaved(!saveExpiry(deviceStore(), next));
    return sync(next, ask);
  }, [sync]);

  return {
    state: forOwner(state, owner),
    alerts,
    notSaved,
    supported: on && expiryAlertsSupported(),
    save: (draft: Draft, id?: string) => change(upsertItem(current.current, owner ? { ...draft, owner } : draft, id), true),
    remove: (id: string) => change(removeItem(current.current, id), false),
    removeForJourney: (journeyId: string) => change({ ...current.current, items: current.current.items.filter(item => item.journeyId !== journeyId) }, false),
    clear: () => { const done = change(EMPTY_EXPIRY, false); clearExpiry(deviceStore()); return done; },
  };
}

export type Expiry = ReturnType<typeof useExpiry>;
