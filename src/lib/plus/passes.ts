/**
 * What Plus sells. A pass is paid once, in Egyptian pounds, and runs for a fixed time. Nothing renews and no card is kept.
 * The length of each pass is set in the database (grant_plus), the price here. Prices are in piastres (1/100 of a pound).
 * The Kashier account takes pounds only, so foreign cards are charged in pounds and converted by their bank.
 */
export const PASSES = {
  month: { minor: 6_000, label: { en: '1 month', ar: 'شهر' } },
  year: { minor: 60_000, label: { en: '12 months', ar: '١٢ شهر' } },
} as const;

export type PassId = keyof typeof PASSES;
export const CURRENCY = 'EGP';

export const isPass = (value: unknown): value is PassId => typeof value === 'string' && Object.hasOwn(PASSES, value);

/** The price as Kashier takes it: pounds with two decimals. */
export const priceText = (pass: PassId): string => (PASSES[pass].minor / 100).toFixed(2);

/** The price as a person reads it: EGP 60 or ٦٠ ج.م. */
export const priceLabel = (pass: PassId, language: 'en' | 'ar' = 'en'): string =>
  new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(PASSES[pass].minor / 100);

/** How much less a month costs on the 12-month pass than on single months, in whole percent. */
export const yearSavingPercent = (): number => Math.round((1 - PASSES.year.minor / 12 / PASSES.month.minor) * 100);
