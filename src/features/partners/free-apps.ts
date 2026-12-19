import { topicsIn } from './partners';
import type { Localized } from '@/knowledge/procedures/types';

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
  /** Word topics of a question (partners.ts) that the card shows under too. */
  topics?: readonly string[];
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
  {
    id: 'inegypt',
    name: { en: 'InEgypt', ar: 'InEgypt' },
    // The first sentence of each is the maker's own line (their long dash is a colon here). The second is ours: what is paid is said on the card.
    offer: {
      en: 'Free iPhone app for visiting and getting around Egypt: day-by-day trip plans, Cairo Metro/train/bus routes, and dated fair prices & scam tips. Free to download, with an optional paid Pro tier.',
      ar: 'تطبيق مجاني للآيفون للسفر والتنقل في مصر: خطط رحلتك يومًا بيوم، واعرف مسارات المترو والقطارات والأتوبيسات، والأسعار العادلة وأشهر طرق الاحتيال قبل الدفع. التحميل ببلاش، وفيه اشتراك Pro مدفوع اختياري.',
    },
    website: { en: 'https://inegypt.app/', ar: 'https://inegypt.app/ar/' },
    logo: '/partners/inegypt.svg',
    services: [],
    topics: ['tours'],
    words: [/\btrains?\b(?! (my|our|the|new|a|an|staff|employees)\b)/i, /\bget(ting)? around\b/i, /قطار/],
  },
  {
    id: 'egypt-trains',
    name: { en: 'Egypt Trains', ar: 'قطارات مصر - القطر وصل فين' },
    offer: {
      en: 'Where’s your train, and how late is it? Egypt Trains tells you from the passengers on board, shows the platform number before you reach the station, and alerts you before your stop.',
      ar: 'القطر وصل فين وبيتأخر قد إيه؟ التطبيق بيعرّفك من الركاب اللي فيه، ويقولك رقم الرصيف قبل ما توصل المحطة، وينبّهك قبل محطتك.',
    },
    // Their page is Arabic by default; `?lang=en` is its English version (their own language switch links there).
    website: { en: 'https://egypttrains.com/train-app?lang=en', ar: 'https://egypttrains.com/train-app' },
    logo: '/partners/egypt-trains.png',
    // No guide of ours is about trains yet, so it shows on the home screen and under a question about one.
    services: [],
    // Arabic has no word boundary in a regex: "القطري" (Qatari) and the country "قطر" must not match, so only the forms with the article, "قطار" and "سكة حديد" do.
    words: [
      /\btrains?\b(?!\s+(?:them|him|her|my|our|your|the|an?|two|egyptian)\b)/i, /\brailway/i,
      /قطار/, /القطر(?![\u0621-\u064A])/, /للقطر(?![\u0621-\u064A])/, /سك(?:ة|ه) (?:ال)?حديد/,
    ],
  },
];

/** The free apps that fit the services on screen or the words of the question. */
export function freeAppsFor(services: { id: string }[], question = ''): FreeApp[] {
  const ids = new Set(services.map(service => service.id));
  const topics = topicsIn(question);
  return FREE_APPS.filter(app => app.services.some(id => ids.has(id)) || app.words.some(words => words.test(question)) || app.topics?.some(topic => topics.includes(topic)));
}
