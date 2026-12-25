import { beforeEach, describe, expect, it } from 'vitest';
import { dismissInvite, INVITE_DISMISSED_KEY, INVITE_QUIET_DAYS, INVITE_SEEN_KEY, inviteQuiet, inviteSeen, markInviteSeen, mayShowInvite, resetInviteMemory, type InviteStores } from './share-invite';

const memoryStore = () => { const data = new Map<string, string>(); return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); } }; };
const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 25, 10);

beforeEach(resetInviteMemory);

describe('when the invitation may show', () => {
  it('shows to a guest who is ready, once per browser session', () => {
    const stores: InviteStores = { local: memoryStore(), session: memoryStore() };
    expect(mayShowInvite(stores, now, true)).toBe(true);
    markInviteSeen(stores);
    expect(inviteSeen(stores)).toBe(true);
    expect(mayShowInvite(stores, now, true)).toBe(false);
    expect(stores.session!.getItem(INVITE_SEEN_KEY)).toBe('1');
  });

  it('does not show before the guest is ready', () => {
    expect(mayShowInvite({ local: memoryStore(), session: memoryStore() }, now, false)).toBe(false);
  });

  it('stays away for seven days after "Maybe later", then may show again', () => {
    const stores: InviteStores = { local: memoryStore(), session: memoryStore() };
    dismissInvite(stores, now);
    expect(JSON.parse(stores.local!.getItem(INVITE_DISMISSED_KEY)!)).toEqual({ until: now + INVITE_QUIET_DAYS * DAY });
    expect(INVITE_QUIET_DAYS).toBe(7);
    expect(inviteQuiet(stores, now + 6 * DAY + 23 * 60 * 60 * 1000)).toBe(true);
    expect(inviteQuiet(stores, now + 7 * DAY + 1)).toBe(false);
    expect(mayShowInvite(stores, now + 8 * DAY, true)).toBe(true);
  });

  it('remembers a dismissal across a new browser session, because it is kept in the browser itself', () => {
    const local = memoryStore();
    dismissInvite({ local, session: memoryStore() }, now);
    resetInviteMemory();
    expect(mayShowInvite({ local, session: memoryStore() }, now + DAY, true)).toBe(false);
  });

  it('ignores a damaged or edited record', () => {
    const local = memoryStore();
    local.setItem(INVITE_DISMISSED_KEY, '{"until":"never"}');
    expect(inviteQuiet({ local, session: memoryStore() }, now)).toBe(false);
    local.setItem(INVITE_DISMISSED_KEY, 'not json');
    expect(inviteQuiet({ local, session: memoryStore() }, now)).toBe(false);
  });

  it('still shows once and still honours "Maybe later" while storage is blocked, using memory', () => {
    const stores: InviteStores = { local: blocked, session: blocked };
    expect(mayShowInvite(stores, now, true)).toBe(true);
    markInviteSeen(stores);
    expect(mayShowInvite(stores, now, true)).toBe(false);
    resetInviteMemory();
    dismissInvite(stores, now);
    expect(inviteQuiet(stores, now + DAY)).toBe(true);
    expect(() => dismissInvite({ local: undefined, session: undefined }, now)).not.toThrow();
  });
});
