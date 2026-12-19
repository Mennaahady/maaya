'use client';

import { useEffect, useRef } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import { isShareable } from '@/features/checkins/checkin';
import type { Journey } from '@/features/journey/storage';

/**
 * While signed in, sends each step check-in to the server a moment after the person stops typing.
 * Only check-ins that could be shared go: no blocking details, within the length limit. Each change is
 * sent once, and a failed send is tried again on the next change.
 */
export function useCheckInSync(backend: Backend | null, signedIn: boolean, journey: Journey | null, delayMs = 1000) {
  const sent = useRef<Record<string, string>>({});

  useEffect(() => { if (!signedIn) sent.current = {}; }, [signedIn]);

  useEffect(() => {
    if (!backend || !signedIn || !journey) return;
    const timer = setTimeout(() => {
      for (const checkIn of Object.values(journey.checkIns)) {
        if (!isShareable(checkIn)) continue;
        const key = `${journey.procedureId}:${checkIn.stepId}`;
        const version = JSON.stringify([checkIn.stance, checkIn.note, checkIn.cost ?? null]);
        if (sent.current[key] === version) continue;
        sent.current[key] = version;
        void backend.submitCheckIn({ procedureId: journey.procedureId, stepId: checkIn.stepId, stance: checkIn.stance, note: checkIn.note, cost: checkIn.cost ?? null })
          .then(result => { if (!result.ok && sent.current[key] === version) delete sent.current[key]; });
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, [backend, signedIn, journey, delayMs]);
}
