/**
 * One question's allowance of model calls and time, shared by every part that calls a model, so no path through
 * the pipeline can run on. When it is spent, or the person has gone, the next call is refused and the call in
 * progress is stopped, and the person gets the checked passages.
 */

/** The most calls the longest path makes today: the preview's router twice, the router twice, five agent turns and the one-step answer. */
export const MAX_CALLS = 10;
/** The slowest of 96 real questions took 21.5 seconds, run four at a time (17 December 2026). */
export const MAX_MS = 30_000;

export type Limits = { calls: number; ms: number };

export function createBudget(signal: AbortSignal | undefined, refuse: (why: string) => Error, { calls, ms }: Limits = { calls: MAX_CALLS, ms: MAX_MS }) {
  const deadline = AbortSignal.timeout(ms);
  const stop = signal ? AbortSignal.any([signal, deadline]) : deadline;
  let used = 0;
  return async <T>(run: (options: { signal: AbortSignal }) => Promise<T>): Promise<T> => {
    if (stop.aborted) throw refuse('out of time');
    if (used >= calls) throw refuse('out of calls');
    used += 1;
    let gaveUp = () => {};
    // Raced as well as passed on, so a provider that ignores the signal still cannot hold the request open.
    const late = new Promise<never>((_, reject) => { gaveUp = () => reject(refuse('out of time')); stop.addEventListener('abort', gaveUp, { once: true }); });
    try { return await Promise.race([run({ signal: stop }), late]); }
    finally { stop.removeEventListener('abort', gaveUp); }
  };
}
