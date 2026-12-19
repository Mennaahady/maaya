import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncExpiryAlerts } from './expiry-alerts';

const plugin = vi.hoisted(() => ({ pending: new Set<number>(), permission: 'granted', refuse: new Set<number>(), asked: 0 }));
vi.mock('./platform', () => ({ isNative: () => true, isAndroidApp: () => true }));
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: async () => ({ display: plugin.permission }),
    requestPermissions: async () => { plugin.asked += 1; return { display: plugin.permission }; },
    getPending: async () => ({ notifications: [...plugin.pending].map(id => ({ id })) }),
    cancel: async ({ notifications }: { notifications: { id: number }[] }) => { for (const item of notifications) plugin.pending.delete(item.id); },
    schedule: async ({ notifications }: { notifications: { id: number; body: string }[] }) => { for (const item of notifications) if (!plugin.refuse.has(item.id)) plugin.pending.add(item.id); },
  },
}));

const alert = (id: number) => ({ id, itemId: 'a', lead: 1, day: '2027-01-01', at: new Date('2027-01-01T07:00:00Z') });
const sync = (ids: number[], ask = false) => syncExpiryAlerts(ids.map(alert), 'en', { ask });

beforeEach(() => { plugin.pending = new Set([1001]); plugin.permission = 'granted'; plugin.refuse = new Set(); plugin.asked = 0; vi.stubEnv('NEXT_PUBLIC_MAAYA_ALERTS_ANDROID', '1'); });

describe('expiry alerts on the phone', () => {
  it('leaves the phone alone and says unsupported while the platform switch is off', async () => {
    vi.stubEnv('NEXT_PUBLIC_MAAYA_ALERTS_ANDROID', '');
    expect(await sync([2000], true)).toEqual({ state: 'unsupported', scheduled: [] });
    expect([...plugin.pending]).toEqual([1001]);
  });

  it('replaces its own alerts, never the checklist reminder, and does it once however often asked', async () => {
    await sync([2000, 2001]);
    await sync([2000, 2001]);
    expect([...plugin.pending].sort()).toEqual([1001, 2000, 2001]);
    await sync([2002]);
    expect([...plugin.pending].sort()).toEqual([1001, 2002]);
    await sync([]);
    expect([...plugin.pending]).toEqual([1001]);
  });

  it('reports only what the phone confirms it holds', async () => {
    plugin.refuse.add(2001);
    expect(await sync([2000, 2001])).toEqual({ state: 'partial', scheduled: [2000] });
  });

  it('never asks on its own, and drops its alerts when permission is withdrawn', async () => {
    await sync([2000]);
    plugin.permission = 'denied';
    expect(await sync([2000])).toEqual({ state: 'denied', scheduled: [] });
    expect(plugin.asked).toBe(0);
    plugin.permission = 'prompt';
    await sync([2000]);
    expect(plugin.asked).toBe(0);
    await sync([2000], true);
    expect(plugin.asked).toBe(1);
  });
});
