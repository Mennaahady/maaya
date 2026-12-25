import type { KeyValueStore } from '@/features/journey/storage';

/**
 * Where to bring someone after they sign in, so they never end up on the account screen wondering what happened.
 * Only a screen name and, for sharing, a service id from our own list: no text, no email, nothing a person typed.
 * It lasts 30 minutes, in this tab only, and is cleared the moment it is used.
 */
export const RETURN_KEY = 'maaya.return.v1';
export const RETURN_MINUTES = 30;

export type ReturnTarget = {
  /** The screen the person was on, and the one "Back to guide" brings them to. */
  back: string;
  /** Set when sign-in was started to share an experience: the story form opens when it is done. */
  share?: { procedureId: string | null };
  at: number;
};

type Check = { views: readonly string[]; isProcedure: (id: string) => boolean };

/** Held here too, so a blocked storage still works until the page is reloaded. */
let held: ReturnTarget | null = null;

export function saveReturn(store: KeyValueStore | undefined, target: Omit<ReturnTarget, 'at'>, now: number): void {
  held = { ...target, at: now };
  try { store?.setItem(RETURN_KEY, JSON.stringify(held)); } catch { /* held in memory */ }
}

function valid(value: unknown, check: Check, now: number): ReturnTarget | null {
  if (typeof value !== 'object' || value === null) return null;
  const { back, share, at } = value as Record<string, unknown>;
  if (typeof back !== 'string' || !check.views.includes(back) || back === 'account') return null;
  if (typeof at !== 'number' || !Number.isFinite(at) || now - at > RETURN_MINUTES * 60_000 || at > now + 60_000) return null;
  if (share === undefined) return { back, at };
  if (typeof share !== 'object' || share === null) return null;
  const id = (share as Record<string, unknown>).procedureId;
  if (id !== null && (typeof id !== 'string' || !check.isProcedure(id))) return null;
  return { back, share: { procedureId: id }, at };
}

/** The target if there is a fresh, valid one. Anything else, including a tampered value, is nothing. */
export function loadReturn(store: KeyValueStore | undefined, check: Check, now: number): ReturnTarget | null {
  let raw: string | null;
  try {
    if (!store) return valid(held, check, now);
    raw = store.getItem(RETURN_KEY);
  } catch { return valid(held, check, now); }
  if (!raw) return null;
  try { return valid(JSON.parse(raw), check, now); } catch { return null; }
}

export function clearReturn(store: KeyValueStore | undefined): void {
  held = null;
  try { store?.removeItem(RETURN_KEY); } catch { /* nothing to do */ }
}
