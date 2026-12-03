import { isNative } from './platform';

type Language = 'en' | 'ar';

/** A single reminder, so setting it again replaces the last one. */
export const REMINDER_ID = 1001;
export const REMINDER_DAYS = 2;

const TEXT = {
  en: { title: 'Pick up your journey', body: 'Your steps are waiting where you left them.' },
  ar: { title: 'كمّل مشوارك', body: 'خطواتك مستنياك عند آخر حاجة وقفت عندها.' },
};

export type ReminderResult = { ok: true; at: string } | { ok: false; reason: 'unavailable' | 'denied' | 'failed' };

/** Reminders are scheduled on the phone itself: no server, no push service, nothing sent anywhere. Only in the app. */
export const remindersAvailable = (): boolean => isNative();

/**
 * Ask once to remind the person to come back. The notification says nothing about which procedure it is,
 * because a lock screen is visible to other people.
 */
export async function scheduleJourneyReminder(language: Language, now: Date = new Date(), days = REMINDER_DAYS): Promise<ReminderResult> {
  if (!remindersAvailable()) return { ok: false, reason: 'unavailable' };
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const permission = await LocalNotifications.requestPermissions();
    if (permission.display !== 'granted') return { ok: false, reason: 'denied' };
    const at = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
    await LocalNotifications.schedule({ notifications: [{ id: REMINDER_ID, title: TEXT[language].title, body: TEXT[language].body, schedule: { at, allowWhileIdle: true }, isExactNotification: false }] });
    return { ok: true, at: at.toISOString() };
  } catch { return { ok: false, reason: 'failed' }; }
}

export async function cancelJourneyReminder(): Promise<void> {
  if (!remindersAvailable()) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  } catch { /* nothing to cancel */ }
}
