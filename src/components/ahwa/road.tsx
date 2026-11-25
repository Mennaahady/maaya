import type { CSSProperties, ReactNode } from 'react';

export type StopState = 'done' | 'here' | 'todo';
export type Stop = { key: string; state: StopState; content: ReactNode };

/**
 * The signature move: steps are stops on a winding road. Each row draws the road segment to the
 * next stop with a stretched SVG path (non-scaling stroke keeps the line weight even).
 * Stops alternate sides so the road winds. Direction mirrors with the document.
 * `animate` lays the road down once, stop by stop, when the road first appears.
 */
export function Road({ stops, label, animate = false }: { stops: Stop[]; label: string; animate?: boolean }) {
  return (
    <ol className={animate ? 'road road-animate' : 'road'} aria-label={label}>
      {stops.map((stop, index) => {
        const side = index % 2 === 0 ? 'a' : 'b';
        const last = index === stops.length - 1;
        return (
          <li key={stop.key} className={`road-stop is-${stop.state} side-${side}`} style={{ '--i': index } as CSSProperties}>
            {!last && (
              <svg className="road-path" viewBox="0 0 56 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d={side === 'a' ? 'M14 0C14 55 42 45 42 100' : 'M42 0C42 55 14 45 14 100'} vectorEffect="non-scaling-stroke" />
              </svg>
            )}
            <div className="road-body">{stop.content}</div>
          </li>
        );
      })}
    </ol>
  );
}
