import type { Language } from '@/shared/i18n/direction';

/** One thing to do at the weekend. Added only once the place has agreed to be listed. */
export type WeekendPlan = {
  id: string;
  name: string;
  line: Record<Language, string>;
  button: Record<Language, string>;
  /** Whose it is. Never "partner" or "paid": Morrow is MJOAT's own. */
  note: Record<Language, string>;
  url: (language: Language) => string;
};

/** Tells each site's own statistics that the visit came from Ma'aya. */
const TAG = 'utm_source=maaya&utm_medium=referral&utm_campaign=weekend-plans';

/** Morrow first. Morrow sells original physical art only: no classes or workshops may be promised for it. */
export const WEEKEND_PLANS: readonly WeekendPlan[] = [
  {
    id: 'morrow',
    name: 'Morrow',
    line: { en: 'Original art by Egyptian artists, delivered.', ar: 'أعمال فنية أصلية من فنانين مصريين، وتوصلك لحد بيتك.' },
    button: { en: 'See the art', ar: 'شوف الأعمال' },
    note: { en: 'From Morrow, a product of MJOAT', ar: 'من Morrow، منتج من MJOAT' },
    url: language => `https://morrow-gallery.com/${language}?${TAG}`,
  },
];

/** While the only thing listed is art, the page is named for that rather than promising plans. */
export const weekendName = (words: { weekendTitle: string; egyptianArt: string }) => (WEEKEND_PLANS.every(plan => plan.id === 'morrow') ? words.egyptianArt : words.weekendTitle);
