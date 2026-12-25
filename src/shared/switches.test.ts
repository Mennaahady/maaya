import { afterEach, describe, expect, it, vi } from 'vitest';
import { switches } from './switches';

afterEach(() => vi.unstubAllEnvs());

describe('rollout switches', () => {
  it('are all off when nothing is set, so a deploy changes nothing by itself', () => {
    expect(switches()).toEqual({ recentReports: false, tailoredJourneys: false, expiryReminders: false, companionMemory: false, shareInvite: false, nativeAlerts: { android: false, ios: false } });
  });

  it('turns on one at a time, and only for the value 1', () => {
    vi.stubEnv('NEXT_PUBLIC_MAAYA_TAILORED_JOURNEYS', '1');
    vi.stubEnv('NEXT_PUBLIC_MAAYA_RECENT_REPORTS', 'true');
    expect(switches()).toMatchObject({ tailoredJourneys: true, recentReports: false, expiryReminders: false, companionMemory: false });
  });

  it('keeps the invitation to share an experience on its own switch', () => {
    vi.stubEnv('NEXT_PUBLIC_MAAYA_SHARE_INVITE', '1');
    expect(switches()).toMatchObject({ shareInvite: true, tailoredJourneys: false, companionMemory: false });
  });

  it('keeps native alerts apart for each platform', () => {
    vi.stubEnv('NEXT_PUBLIC_MAAYA_ALERTS_ANDROID', '1');
    expect(switches().nativeAlerts).toEqual({ android: true, ios: false });
  });
});
