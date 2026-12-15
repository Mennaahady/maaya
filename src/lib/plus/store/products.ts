import { PASSES, type PassId } from '../passes';

/** The app's id on both stores. It is permanent, and a test keeps it the same as capacitor.config.ts. */
export const STORE_APP_ID = 'com.maayaapp.app';

export type Store = 'apple' | 'google';

/**
 * The two products created by hand in App Store Connect and Play Console, one for each pass. The ids are the same on both stores.
 * Apple: type "Non-Renewing Subscription" (a Consumable also works, the checks accept both). Google: a one-time product that is consumed after it is granted.
 */
export const STORE_PRODUCTS: Record<PassId, string> = {
  month: `${STORE_APP_ID}.plus.month`,
  year: `${STORE_APP_ID}.plus.year`,
};

export const PRODUCT_IDS: string[] = (Object.keys(PASSES) as PassId[]).map(pass => STORE_PRODUCTS[pass]);

/** The pass a store product id stands for, or null for any id we do not sell. */
export function passOfProduct(productId: unknown): PassId | null {
  return (Object.keys(STORE_PRODUCTS) as PassId[]).find(pass => STORE_PRODUCTS[pass] === productId) ?? null;
}

/** What checking a purchase with a store says. Nothing is granted by this: the server grants only after `ok`. */
export type StoreCheck =
  | { ok: true; transactionId: string; productId: string; pass: PassId; /** The Ma’aya account the purchase was made for, as the store holds it. */ accountId: string | null; test: boolean; token: string | null }
  | { ok: false; reason: 'invalid' | 'wrong-app' | 'unknown-product' | 'pending' | 'revoked' | 'unavailable' };

/** Anything a person's account id can look like once the store hands it back: compared without regard to case. */
export const sameAccount = (a: string | null | undefined, b: string | null | undefined): boolean => Boolean(a && b && a.toLowerCase() === b.toLowerCase());
