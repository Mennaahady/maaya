/**
 * A sign-in the person started in this tab, so that when a session arrives (after an email code, or after Google brings
 * the browser back to the site) it is counted as finished once. Only a flag: no address, no name, nothing else.
 */
const KEY = 'maaya.signin.started.v1';

const tab = (): Storage | undefined => { try { return typeof window === 'undefined' ? undefined : window.sessionStorage; } catch { return undefined; } };

let held = false;

export function markSignInStarted(): void {
  held = true;
  try { tab()?.setItem(KEY, '1'); } catch { /* held in memory */ }
}

/** True once for each started sign-in. */
export function takeSignInStarted(): boolean {
  let flagged = held;
  held = false;
  try { if (tab()?.getItem(KEY) === '1') { flagged = true; tab()?.removeItem(KEY); } } catch { /* memory only */ }
  return flagged;
}
