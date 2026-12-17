import { vi } from 'vitest';
import type { Backend } from '@/infrastructure/backend/backend';

const ok = { ok: true as const, value: undefined };

/** A backend where every call succeeds and nothing is saved. Pass overrides for the calls a test cares about. */
export function fakeBackend(over: Partial<Backend> = {}): Backend {
  return {
    getSession: vi.fn().mockResolvedValue(null),
    accessToken: vi.fn().mockResolvedValue(null),
    plusUntil: vi.fn().mockResolvedValue({ ok: true, value: null }),
    aiCredits: vi.fn().mockResolvedValue({ ok: true, value: 0 }),
    redeemPromo: vi.fn().mockResolvedValue({ ok: true, value: 'invalid' }),
    onSessionChange: vi.fn(() => () => {}),
    signInWithEmail: vi.fn().mockResolvedValue(ok),
    verifyEmailCode: vi.fn().mockResolvedValue(ok),
    signInWithProvider: vi.fn().mockResolvedValue(ok),
    signInWithGoogleToken: vi.fn().mockResolvedValue(ok),
    signInWithAppleToken: vi.fn().mockResolvedValue(ok),
    handleAuthLink: vi.fn().mockResolvedValue(ok),
    signOut: vi.fn().mockResolvedValue(ok),
    deleteAccount: vi.fn().mockResolvedValue(ok),
    loadAudience: vi.fn().mockResolvedValue({ ok: true, value: null }),
    saveAudience: vi.fn().mockResolvedValue(ok),
    submitCheckIn: vi.fn().mockResolvedValue(ok),
    listPublicCheckIns: vi.fn().mockResolvedValue({ ok: true, value: {} }),
    submitStory: vi.fn().mockResolvedValue(ok),
    listStories: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    submitOfficeReport: vi.fn().mockResolvedValue(ok),
    listOfficeReports: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    ratePlace: vi.fn().mockResolvedValue(ok),
    listPlaceRatings: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    addPlace: vi.fn().mockResolvedValue(ok),
    listPlaces: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    confirmPlace: vi.fn().mockResolvedValue(ok),
    report: vi.fn().mockResolvedValue(ok),
    blockAuthor: vi.fn().mockResolvedValue(ok),
    listBlocked: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    unblock: vi.fn().mockResolvedValue(ok),
    isModerator: vi.fn().mockResolvedValue({ ok: true, value: false }),
    listHeldStories: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    getStory: vi.fn().mockResolvedValue({ ok: true, value: null }),
    reviewStory: vi.fn().mockResolvedValue(ok),
    listHeldOfficeNotes: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    getOfficeNote: vi.fn().mockResolvedValue({ ok: true, value: null }),
    reviewOfficeNote: vi.fn().mockResolvedValue(ok),
    listPendingPlaces: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    reviewPlace: vi.fn().mockResolvedValue(ok),
    listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    resolveReport: vi.fn().mockResolvedValue(ok),
    banAuthor: vi.fn().mockResolvedValue(ok),
    listPlusPeople: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    listPlusOrders: vi.fn().mockResolvedValue({ ok: true, value: { total: 0, activeNow: 0, revenueMinor: 0, orders: [] } }),
    listAccounts: vi.fn().mockResolvedValue({ ok: true, value: { total: 0, accounts: [] } }),
    listBanned: vi.fn().mockResolvedValue({ ok: true, value: [] }),
    unban: vi.fn().mockResolvedValue(ok),
    ...over,
  };
}

export const signedInSession = { userId: 'u1', email: 'a@example.com' };
