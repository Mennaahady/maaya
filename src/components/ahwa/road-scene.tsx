'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The home screen's picture: the sun from the mark coming up over a road, and a microbus on its way. It moves on
 * its own, so one tap holds it still, and it also rests while it is off the screen.
 */
export function RoadScene({ pauseLabel }: { pauseLabel: string }) {
  const [paused, setPaused] = useState(false);
  const [away, setAway] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return;
    const watcher = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, []);

  return (
    <button ref={ref} type="button" className={paused || away ? 'scene held' : 'scene'} aria-label={pauseLabel} aria-pressed={paused} onClick={() => setPaused(value => !value)}>
      <svg aria-hidden="true" focusable="false">
        {/* The sun is its own drawing, sized by the height of the box. The landscape is sized by the width and
            trims its top in a wide or short box, which would slice the sun flat. */}
        <svg x="49%" width="50%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet">
          <circle className="scene-sun" cx="50" cy="36" r="21" />
        </svg>
        <svg viewBox="0 0 400 100" preserveAspectRatio="xMidYMax slice">
          <path className="scene-far" d="M0 62Q70 30 150 58T300 52T400 46V100H0Z" />
          <path className="scene-road" d="M-10 86Q200 70 410 86" />
          <path className="scene-lane" d="M-10 86Q200 70 410 86" />
          <Microbus />
        </svg>
      </svg>
    </button>
  );
}

export function Microbus() {
  return (
    <g className="scene-van">
      <g className="scene-body">
        <path className="van-shell" d="M2 62Q2 55 10 55H35Q43 55 46 64L48 70V76H2Z" />
        <path className="van-glass" d="M7 60H15V67H7ZM19 60H27V67H19ZM31 60H37L40 67H31Z" />
        <circle className="van-wheel" cx="13" cy="77" r="5" />
        <circle className="van-wheel" cx="37" cy="77" r="5" />
      </g>
    </g>
  );
}
