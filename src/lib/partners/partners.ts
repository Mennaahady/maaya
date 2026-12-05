import type { Localized } from '@/lib/procedures/types';

/**
 * Businesses listed as partners. A listing is not guidance and not a recommendation: it is shown apart, under a
 * “Partner” flag, and never changes the checked steps, the places or what people wrote. Say only what the business
 * has told us, in our own words. No licence or quality is claimed without proof.
 */
export type Partner = {
  id: string;
  name: string;
  offer: Localized;
  /** In international form, as it is read out. */
  phone: string;
  /** Their own website, opened outside the app. A listing is the one place the app links out. */
  website: string;
  /** Their own logo, kept in the app so that showing it asks nothing of their server. */
  logo: { src: string; width: number; height: number };
};

export const PARTNERS: Partner[] = [
  {
    id: 'ankhora',
    name: 'Ankhora',
    offer: {
      en: 'Private tours in Giza, Cairo, Luxor, Aswan, Alexandria, and Hurghada and the Red Sea, arranged by Karim. Ask what is included and the price before you agree.',
      ar: 'جولات خاصة في الجيزة والقاهرة والأقصر وأسوان وإسكندرية والغردقة والبحر الأحمر، بيرتّبها كريم. اسأل عن اللي داخل فيها وعن السعر قبل ما توافق.',
    },
    phone: '+20 15 54461157',
    website: 'https://ankhoraegypt.com/',
    logo: { src: '/partners/ankhora.svg', width: 348, height: 94 },
  },
];
