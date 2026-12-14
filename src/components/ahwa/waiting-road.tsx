'use client';

import { useEffect, useState } from 'react';
import { Microbus } from './road-scene';

// Shorter waits than this are not worth drawing: the picture would only flash.
const AFTER_MS = 500;

/**
 * The home road's microbus, driving while something is being fetched. It is only a picture: the button that
 * started the work already says in words that it is running.
 */
export function WaitingRoad() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!shown) return null;
  return (
    <div className="wait-road" aria-hidden="true">
      <svg viewBox="0 46 400 46" preserveAspectRatio="xMidYMax slice" focusable="false">
        <path className="scene-road" d="M-10 86Q200 70 410 86" />
        <path className="scene-lane" d="M-10 86Q200 70 410 86" />
        <Microbus />
      </svg>
    </div>
  );
}
