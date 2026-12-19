import type { KeyValueStore } from '@/features/journey/storage';

export const DEVICE_CODE_KEY = 'maaya.device.v1';

/**
 * A random code kept on this device, sent with each AI question so that the server counts this device's free
 * questions on their own. It says nothing about the person, and clearing the app's storage makes a new one.
 */
export function deviceCode(store: KeyValueStore | undefined, make: () => string = () => crypto.randomUUID()): string | null {
  try {
    const kept = store?.getItem(DEVICE_CODE_KEY);
    if (kept && /^[A-Za-z0-9-]{16,64}$/.test(kept)) return kept;
    const code = make();
    store?.setItem(DEVICE_CODE_KEY, code);
    return code;
  } catch { return null; }
}
