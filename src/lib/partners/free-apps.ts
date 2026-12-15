import type { Localized } from '@/lib/procedures/types';

/**
 * Free apps we recommend. Not partners: nobody pays, in either direction, so the card is never flagged as a paid
 * or pilot partner. The name and the line are the ones the maker sent us. They are not in the `partners` table,
 * which is for paid and trial listings and needs a phone number and a logo.
 */
export type FreeApp = {
  id: string;
  name: Localized;
  offer: Localized;
  website: Localized;
  /** Their logo, a file of ours, square. The card's colours are theirs too: see `.friend-<id>` in globals.css. */
  logo: string;
  /** Service ids under whose steps and answers the card shows. */
  services: readonly string[];
  /** Words of a question that the card shows under, matched on the phone. */
  words: readonly RegExp[];
};

export const FREE_APPS: readonly FreeApp[] = [
  {
    id: 'sekka',
    name: { en: 'Sekka', ar: 'سكّة' },
    offer: {
      en: 'Not sure how to get there? Tell Sekka where you’re going and it’ll show you what to ride, where to hop on and where to hop off, in Greater Cairo and Alexandria. Free, and works offline.',
      ar: 'مش عارف تروح إزاي؟ قول لسكّة رايح فين، ويقولك تركب إيه، ومنين، وتنزل فين. في القاهرة الكبرى وإسكندرية، ببلاش ومن غير نت.',
    },
    website: { en: 'https://sekka-eg.com/en/', ar: 'https://sekka-eg.com' },
    logo: '/partners/sekka.svg',
    services: ['metro-tickets', 'metro-subscription'],
    words: [
      /\bhow (do|can) (i|we) get (to|from)\b/i, /\bmicro ?bus/i, /\bbus(es)?\b/i, /\bpublic transport/i, /\bmo?waslat\b/i,
      /مواصلات/, /ميكروباص/, /(إ|ا)زاي (أ|ا)روح/, /(أ|ا)روح .{1,40}(إ|ا)زاي/,
    ],
  },
];

/** The free apps that fit the services on screen or the words of the question. */
export function freeAppsFor(services: { id: string }[], question = ''): FreeApp[] {
  const ids = new Set(services.map(service => service.id));
  return FREE_APPS.filter(app => app.services.some(id => ids.has(id)) || app.words.some(words => words.test(question)));
}
