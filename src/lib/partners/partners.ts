import type { Audience } from '@/lib/audience/audience';
import type { Localized } from '@/lib/procedures/types';

/**
 * Businesses listed as partners. A listing is not guidance and not a recommendation: it is shown apart, under a
 * “Partner” flag, and never changes the checked steps, the places or what people wrote. Say only what the business
 * has told us, in our own words, and how it is connected to us. No licence or quality is claimed without proof.
 */
export type Partner = {
  id: string;
  name: string;
  /** Who it is shown to. */
  audiences: Audience[];
  offer: Localized;
  /** How the business is connected to us, and what we have not done. */
  disclosure: Localized;
  /** In international form, as it is read out. */
  phone: string;
};

export const PARTNERS: Partner[] = [
  {
    id: 'ankhora',
    name: 'Ankhora',
    audiences: ['tourist'],
    offer: {
      en: 'Private tours in Giza, Cairo, Luxor, Aswan, Alexandria, and Hurghada and the Red Sea, arranged by Karim. Ask what is included and the price before you agree.',
      ar: 'جولات خاصة في الجيزة والقاهرة والأقصر وأسوان وإسكندرية والغردقة والبحر الأحمر، بيرتّبها كريم. اسأل عن اللي داخل فيها وعن السعر قبل ما توافق.',
    },
    disclosure: {
      en: 'Karim is a friend of ours. We have not checked this business, and it is not part of our checked steps.',
      ar: 'كريم صاحبنا. مافحصناش النشاط ده، وهو مش جزء من الخطوات اللي بنراجعها.',
    },
    phone: '+20 15 54461157',
  },
];

export const partnersFor = (audience: Audience | null) => PARTNERS.filter(partner => audience !== null && partner.audiences.includes(audience));
