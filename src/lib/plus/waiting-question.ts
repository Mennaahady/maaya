/**
 * A follow-up typed before buying Plus, kept on this device so it can be sent once Plus starts. It goes nowhere
 * until then, and is dropped after a day.
 */
const KEY = 'maaya.follow-up.v1';
const KEEP_MS = 86_400_000;

type Store = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>> | null | undefined;

export function saveWaiting(store: Store, question: string, now = Date.now()): void {
  try { store?.setItem(KEY, JSON.stringify({ question: question.slice(0, 500), at: now })); } catch { /* storage full or off */ }
}

export function loadWaiting(store: Store, now = Date.now()): string | null {
  try {
    const value = JSON.parse(store?.getItem(KEY) ?? 'null') as { question?: unknown; at?: unknown } | null;
    if (!value || typeof value.question !== 'string' || typeof value.at !== 'number' || !value.question.trim()) return null;
    return now - value.at < KEEP_MS ? value.question : null;
  } catch { return null; }
}

export function clearWaiting(store: Store): void {
  try { if (store?.removeItem) store.removeItem(KEY); else store?.setItem(KEY, 'null'); } catch { /* storage off */ }
}
