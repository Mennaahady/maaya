import type { LatLng } from '@/features/places/types';
import { isNative } from './platform';

export type LocationResult = { ok: true; point: LatLng } | { ok: false; reason: 'denied' | 'unavailable' };

const OPTIONS = { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 };

/**
 * The person's approximate position, asked for once. Only call this from a button press. In the app it goes
 * through the phone's own permission prompt, on the website through the browser's. The position is never
 * sent to us or saved.
 */
export async function getPosition(): Promise<LocationResult> {
  try {
    if (isNative()) {
      const { Geolocation } = await import('@capacitor/geolocation');
      const position = await Geolocation.getCurrentPosition(OPTIONS);
      return { ok: true, point: { lat: position.coords.latitude, lng: position.coords.longitude } };
    }
  } catch (error) {
    return { ok: false, reason: /denied|not authorized|permission/i.test(String((error as Error)?.message ?? error)) ? 'denied' : 'unavailable' };
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) return { ok: false, reason: 'unavailable' };
  return new Promise<LocationResult>(resolve => {
    navigator.geolocation.getCurrentPosition(
      position => resolve({ ok: true, point: { lat: position.coords.latitude, lng: position.coords.longitude } }),
      error => resolve({ ok: false, reason: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      OPTIONS,
    );
  });
}
