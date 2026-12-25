'use client';

import { useEffect, useRef } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import { isShareable } from '@/features/checkins/checkin';
import type { Journey } from '@/features/journey/storage';

/**
 * While signed in, sends each step check-in to the server a moment after the person stops typing.
 * Only check-ins that could be shared go: no blocking details, within the length limit.
 *
 * Signing in sends nothing by itself. A check-in goes only if this account wrote it while signed in, or chose to send
 * it with "Send it" (both stamp it with the account: `by`). A check-in written as a guest, or by another account that used
 * this device, stays on the device. Each change is sent once, and a failed send is tried again on the next change.
 */
export function useCheckInSync(backend: Backend | null, userId: string | null, journey: Journey | null, delayMs = 1000) {
  const sent = useRef<Record<string, string>>({});

  // A different account (or none) starts with nothing marked as sent.
  useEffect(() => { sent.current = {}; }, [userId]);

  useEffect(() => {
    if (!backend || !userId || !journey) return;
    const timer = setTimeout(() => {
      for (const checkIn of Object.values(journey.checkIns)) {
        if (checkIn.by !== userId || !isShareable(checkIn)) continue;
        const key = `${journey.procedureId}:${checkIn.stepId}`;
        const version = JSON.stringify([checkIn.stance, checkIn.note, checkIn.cost ?? null]);
        if (sent.current[key] === version) continue;
        sent.current[key] = version;
        void backend.submitCheckIn({ procedureId: journey.procedureId, stepId: checkIn.stepId, stance: checkIn.stance, note: checkIn.note, cost: checkIn.cost ?? null })
          .then(result => { if (!result.ok && sent.current[key] === version) delete sent.current[key]; });
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, [backend, userId, journey, delayMs]);
}
