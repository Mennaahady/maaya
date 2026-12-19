/** Puts expiry alerts on the phone and reads back what it actually holds. Nothing is sent to a server. */
import { FIRST_ALERT_ID, type PlannedAlert } from '@/features/reminders/expiry';
import { switches } from '@/shared/switches';
import { isAndroidApp, isNative } from './platform';

/** A lock screen is seen by others: the same words whatever the date is for. */
export const ALERT_TEXT = {
  en: { title: 'Ma’aya', body: 'You have an upcoming reminder in Ma’aya.' },
  ar: { title: 'معايا', body: 'عندك تذكير قريب في معايا.' },
};

export type AlertState = 'unsupported' | 'denied' | 'not-asked' | 'scheduled' | 'partial' | 'failed';
export type AlertResult = { state: AlertState; /** The alert numbers the phone confirmed. */ scheduled: number[] };

/** Only in the apps, and only on a platform whose alerts were tested on a real phone and switched on. */
export const expiryAlertsSupported = (): boolean => isNative() && switches().nativeAlerts[isAndroidApp() ? 'android' : 'ios'];

export async function syncExpiryAlerts(planned: PlannedAlert[], language: 'en' | 'ar', { ask }: { ask: boolean }): Promise<AlertResult> {
  if (!expiryAlertsSupported()) return { state: 'unsupported', scheduled: [] };
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    let permission = (await LocalNotifications.checkPermissions()).display;
    if (ask && planned.length > 0 && permission !== 'granted' && permission !== 'denied') permission = (await LocalNotifications.requestPermissions()).display;
    const held = async () => (await LocalNotifications.getPending()).notifications.map(item => item.id).filter(id => id >= FIRST_ALERT_ID);
    const old = await held();
    if (old.length > 0) await LocalNotifications.cancel({ notifications: old.map(id => ({ id })) });
    if (permission !== 'granted') return { state: permission === 'denied' ? 'denied' : 'not-asked', scheduled: [] };
    if (planned.length === 0) return { state: 'scheduled', scheduled: [] };
    await LocalNotifications.schedule({
      notifications: planned.map(alert => ({ id: alert.id, ...ALERT_TEXT[language], schedule: { at: alert.at, allowWhileIdle: true }, isExactNotification: false, extra: { open: 'journeys', journeyId: alert.journeyId ?? null } })),
    });
    const now = new Set(await held());
    const scheduled = planned.map(alert => alert.id).filter(id => now.has(id));
    return { state: scheduled.length === planned.length ? 'scheduled' : 'partial', scheduled };
  } catch { return { state: 'failed', scheduled: [] }; }
}

/** A tap on one of these alerts. Returns how to stop listening. */
export async function onExpiryAlertTap(open: (journeyId: string | null) => void): Promise<() => void> {
  if (!expiryAlertsSupported()) return () => {};
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const handle = await LocalNotifications.addListener('localNotificationActionPerformed', event => {
      const extra = event.notification.extra as { open?: string; journeyId?: string | null } | undefined;
      if (extra?.open === 'journeys') open(extra.journeyId ?? null);
    });
    return () => { void handle.remove(); };
  } catch { return () => {}; }
}
