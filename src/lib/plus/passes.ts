/**
 * What Plus sells. A pass is paid once, in Egyptian pounds, and runs for a fixed time. Nothing renews and no card is kept.
 * The length of each pass is set in the database (grant_plus), the price here. Prices are in piastres (1/100 of a pound).
 * The Kashier account takes pounds only, so foreign cards are charged in pounds and converted by their bank.
 */
export const PASSES = {
  month: { minor: 25_000, label: { en: '1 month', ar: 'شهر' } },
  year: { minor: 195_000, label: { en: '12 months', ar: '١٢ شهر' } },
} as const;

export type PassId = keyof typeof PASSES;
export const CURRENCY = 'EGP';

export const isPass = (value: unknown): value is PassId => typeof value === 'string' && Object.hasOwn(PASSES, value);

/** The price as Kashier takes it: pounds with two decimals. */
export const priceText = (pass: PassId): string => (PASSES[pass].minor / 100).toFixed(2);

/** The price as a person reads it: EGP 250 or ٢٥٠ ج.م. */
export const priceLabel = (pass: PassId, language: 'en' | 'ar' = 'en'): string =>
  new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(PASSES[pass].minor / 100);
