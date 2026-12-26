import type { KeyValueStore } from '@/features/journey/storage';

/**
 * The one invitation to share an experience: when it may show, and how long it stays away after "Maybe later".
 * It lives in this browser only. Nothing here is sent anywhere.
 */
export const INVITE_DISMISSED_KEY = 'maaya.invite.share.v1';
export const INVITE_SEEN_KEY = 'maaya.invite.share.seen.v1';
export const INVITE_QUIET_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export type InviteStores = { local: KeyValueStore | undefined; session: KeyValueStore | undefined };

/**
 * Where storage is blocked or full, the same answers are kept here, so the card still shows once per visit and
 * "Maybe later" still holds until the page is closed.
 */
const memory = { until: 0, seen: false };
export const resetInviteMemory = () => { memory.until = 0; memory.seen = false; };

function readUntil(store: KeyValueStore | undefined): number {
  try {
    const raw = store?.getItem(INVITE_DISMISSED_KEY);
    const until = raw ? Number(JSON.parse(raw)?.until) : 0;
    return Number.isFinite(until) ? until : 0;
  } catch { return 0; }
}

/** True while "Maybe later" is still in force. */
export function inviteQuiet(stores: InviteStores, now: number): boolean {
  return Math.max(readUntil(stores.local), memory.until) > now;
}

/** True once the card has been shown in this browser session. */
export function inviteSeen(stores: InviteStores): boolean {
  try { if (stores.session?.getItem(INVITE_SEEN_KEY) === '1') return true; } catch { /* use memory */ }
  return memory.seen;
}

export function markInviteSeen(stores: InviteStores): void {
  memory.seen = true;
  try { stores.session?.setItem(INVITE_SEEN_KEY, '1'); } catch { /* memory holds it */ }
}

/** "Maybe later": stay away for seven days. The expiry is a date in this browser, not a record of the person. */
export function dismissInvite(stores: InviteStores, now: number): void {
  const until = now + INVITE_QUIET_DAYS * DAY_MS;
  memory.until = until;
  try { stores.local?.setItem(INVITE_DISMISSED_KEY, JSON.stringify({ until })); } catch { /* memory holds it */ }
}

/** Whether the card may be drawn now. `ready` says the visitor has ticked a step, is a guest and accounts exist. */
export function mayShowInvite(stores: InviteStores, now: number, ready: boolean): boolean {
  return ready && !inviteQuiet(stores, now) && !inviteSeen(stores);
}
