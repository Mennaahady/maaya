/**
 * Rollout switches for the pre-launch features. Each is off unless the owner sets it to 1 when the site or the
 * app is built, and each feature has a fallback that is what the app did before it:
 *
 * recentReports     old 14-day office summary and the short visit form
 * tailoredJourneys  one saved checklist with every step of the service
 * expiryReminders   no expiry reminders; the two-day journey reminder stays
 * companionMemory   no "what Ma'aya remembers" screen and no next-step card
 * nativeAlerts      reminders are shown as a list in the app, with no phone notification
 * shareInvite       no invitation to share an experience under the checklist (sign-in and check-in fixes stay)
 *
 * Each name is written out in full because the build replaces these with their values.
 */
export type Switches = {
  recentReports: boolean;
  tailoredJourneys: boolean;
  expiryReminders: boolean;
  companionMemory: boolean;
  nativeAlerts: { android: boolean; ios: boolean };
  shareInvite: boolean;
};

export function switches(): Switches {
  return {
    recentReports: process.env.NEXT_PUBLIC_MAAYA_RECENT_REPORTS === '1',
    tailoredJourneys: process.env.NEXT_PUBLIC_MAAYA_TAILORED_JOURNEYS === '1',
    expiryReminders: process.env.NEXT_PUBLIC_MAAYA_EXPIRY_REMINDERS === '1',
    companionMemory: process.env.NEXT_PUBLIC_MAAYA_COMPANION_MEMORY === '1',
    shareInvite: process.env.NEXT_PUBLIC_MAAYA_SHARE_INVITE === '1',
    nativeAlerts: {
      android: process.env.NEXT_PUBLIC_MAAYA_ALERTS_ANDROID === '1',
      ios: process.env.NEXT_PUBLIC_MAAYA_ALERTS_IOS === '1',
    },
  };
}
