import { Capacitor } from '@capacitor/core';

/** True inside the Google Play and App Store apps, false on the website. */
export function isNative(): boolean {
  try { return Capacitor.isNativePlatform(); } catch { return false; }
}

/** True inside the Google Play app only. */
export function isAndroidApp(): boolean {
  try { return Capacitor.getPlatform() === 'android'; } catch { return false; }
}

/** The address sign-in links and Apple and Google sign-in return to. Registered in the Android manifest and iOS Info.plist. */
export const NATIVE_AUTH_REDIRECT = 'maaya://auth';

/** Where a sign-in should come back to: the app on a phone, the website's home page otherwise. */
export function authRedirect(): string | undefined {
  if (isNative()) return NATIVE_AUTH_REDIRECT;
  return typeof window === 'undefined' ? undefined : `${window.location.origin}/`;
}
