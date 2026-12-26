'use client';

import { useEffect, useState } from 'react';
import { deviceStore } from '@/features/journey/storage';
import { PARTNERS, fetchPartners, savePartners, savedPartners, type Partner } from '@/features/partners/partners';
import { MONETIZATION } from '@/features/plus/monetization';

const NONE: Partner[] = [];

/**
 * The partners to show. The website is asked each time the Partners screen is opened, and not before. Until it
 * answers, and when it cannot, the last list read shows, or the one built into the app.
 */
export function usePartners(open: boolean): Partner[] {
  const [partners, setPartners] = useState<Partner[]>(PARTNERS);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    const saved = savedPartners(deviceStore());
    // Read after the first render, so the server and the browser render the same page.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setPartners(saved);
    void fetchPartners().then(fresh => {
      if (!alive || !fresh) return;
      savePartners(deviceStore(), fresh);
      setPartners(fresh);
    });
    return () => { alive = false; };
  }, [open]);
  // No business is listed while nothing is charged for (src/features/plus/monetization.ts).
  return MONETIZATION ? partners : NONE;
}
