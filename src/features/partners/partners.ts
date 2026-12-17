import built from './built-list.json';
import { isUrgent } from '@/ai/urgent';
import { apiBase, apiUrl } from '@/infrastructure/http/api-base';
import type { KeyValueStore } from '@/features/journey/storage';
import type { Localized } from '@/knowledge/procedures/types';

/**
 * Businesses that pay to be listed as partners. A listing is not guidance and not a recommendation: it is shown
 * apart, under a “Paid partner” flag, and never changes the checked steps, the places or what people wrote. Say only what the business
 * has told us, in our own words. No licence or quality is claimed without proof.
 *
 * The owner keeps the list in the `partners` table in Supabase. The website serves the live rows at
 * /partners/list.json, and the website and the apps read it from there, so a partner is added or taken down in
 * the dashboard with no deploy (docs/PARTNERS.md). built-list.json is the copy used when the database cannot be read.
 */
export type Partner = {
  id: string;
  name: string;
  offer: Localized;
  /** In international form, as it is read out. */
  phone: string;
  /** Their own website, opened outside the app. A listing is the one place the app links out. */
  website: string;
  /** Their logo, a file of ours, so that showing it asks nothing of their server. */
  logo: { src: string; width: number; height: number };
  /** True for a free trial listing. It is flagged "Pilot partner" and never "Paid partner", which would be untrue. Left out when not a pilot. */
  pilot?: true;
  /** Service ids or topic ids (categories.ts) under whose answers and steps the card shows. Left out: the Partners screen only. */
  topics?: string[];
};

export const PARTNERS_PATH = '/partners/list.json';
const KEY = 'maaya.partners.v1';
const MOST = 50;
const ID = /^[a-z0-9-]{1,40}$/;
const PHONE = /^\+?[0-9 ]{7,20}$/;
// One file name inside /partners/ (carried in the app) or /partners/logos/ (uploaded since): never another site.
const LOGO = /^\/partners\/(logos\/)?[a-z0-9-]+\.(svg|png|webp|jpg)$/;
const TOPIC = /^[a-z0-9-]{1,60}$/;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown, most: number): value is string => typeof value === 'string' && value.trim() !== '' && value.length <= most;
const isSize = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) <= 2000;

function isWebsite(value: unknown): value is string {
  if (!isText(value, 200)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}

function parsePartner(value: unknown): Partner | null {
  if (!isRecord(value)) return null;
  const { id, name, offer, phone, website, logo, pilot, topics } = value;
  if (typeof id !== 'string' || !ID.test(id)) return null;
  // Not plainly true or false: drop it, so a trial is never shown under the paid flag by mistake.
  if (pilot !== undefined && typeof pilot !== 'boolean') return null;
  if (!isText(name, 60) || !isRecord(offer) || !isText(offer.en, 400) || !isText(offer.ar, 400)) return null;
  if (typeof phone !== 'string' || !PHONE.test(phone) || !isWebsite(website)) return null;
  if (!isRecord(logo) || typeof logo.src !== 'string' || !LOGO.test(logo.src) || !isSize(logo.width) || !isSize(logo.height)) return null;
  // Topics only place the card. A bad one is dropped alone, as it says nothing about the partner itself.
  const places = Array.isArray(topics) ? [...new Set(topics.filter((topic): topic is string => typeof topic === 'string' && TOPIC.test(topic)))].slice(0, 30) : [];
  return { id, name, offer: { en: offer.en, ar: offer.ar }, phone, website, logo: { src: logo.src, width: logo.width, height: logo.height }, ...(pilot === true ? { pilot } : {}), ...(places.length ? { topics: places } : {}) };
}

/**
 * Read a list that came over the network or out of storage. A bad entry is dropped alone. Null means this is no
 * list we can use, which is different from an empty one: an empty list takes every partner down.
 */
export function parsePartners(value: unknown): Partner[] | null {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.partners)) return null;
  const seen = new Set<string>();
  const partners = value.partners.slice(0, MOST).flatMap(entry => {
    const partner = parsePartner(entry);
    if (!partner || seen.has(partner.id)) return [];
    seen.add(partner.id);
    return [partner];
  });
  return partners.length === 0 && value.partners.length > 0 ? null : partners;
}

/** The list as it was when this copy of the app was built. */
export const PARTNERS: Partner[] = parsePartners(built) ?? [];

type Fetcher = (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'json'>>;

/** The list as the website has it now, or null when it cannot be read. Nothing about the person is sent. */
export async function fetchPartners(base: string = apiBase(), fetcher: Fetcher = fetch): Promise<Partner[] | null> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 8000);
  try {
    const response = await fetcher(apiUrl(PARTNERS_PATH, base), { cache: 'no-cache', credentials: 'omit', signal: stop.signal });
    return response.ok ? parsePartners(await response.json()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// The last list read is kept, so a partner who was taken down does not come back when the phone is offline.
export function savedPartners(store: KeyValueStore | undefined): Partner[] | null {
  try { return parsePartners(JSON.parse(store?.getItem(KEY) ?? 'null')); } catch { return null; }
}

export function savePartners(store: KeyValueStore | undefined, partners: Partner[]): void {
  try { store?.setItem(KEY, JSON.stringify({ version: 1, partners })); } catch { /* the list still shows for this visit */ }
}

/** A logo this copy of the app carries comes from the app. One added since comes from the website. */
export function logoSrc(partner: Partner, base: string = apiBase()): string {
  return PARTNERS.some(carried => carried.logo.src === partner.logo.src) ? partner.logo.src : apiUrl(partner.logo.src, base);
}

/**
 * Topics that are no service of ours, found from the words of the question. A partner listed for one shows under
 * an answer to a question that uses those words. The question is matched on the phone and goes nowhere else.
 */
export const WORD_TOPICS: Record<string, readonly RegExp[]> = {
  translation: [/translat/i, /interpret/i, /ترجم/, /\btarg?ama\b/i],
  // Finding somewhere to rent. Not every question that happens at home: a gas bill in a flat is not about renting one.
  flats: [
    /\b(rent|renting|rental|lease|furnished)\b.*\b(flats?|apartments?|rooms?|house|studio)\b/i,
    /\b(flats?|apartments?|rooms?|house|studio)\b.*\b(for rent|to rent)\b/i, /\baccommodation\b/i, /\bplace to (live|stay)\b/i,
    /(إيجار|ايجار|أأجر|اأجر|مفروش).*شق/, /شق[ةه].*(إيجار|ايجار|مفروش)/, /سكن مفروش/,
    /\bsha(2|22|k)?a\b.*\b(2?e?gar|egar)\b/i, /\b(2agar|egar)\b.*\bsha(2|22|k)?a\b/i,
  ],
  // Trips and sightseeing. Not "tourist", which is said about visas and residence too.
  tours: [
    /\btour(s|ing)?\b/i, /\bsightseeing\b/i, /\bexcursions?\b/i, /\bday ?trips?\b/i, /\bpyramids?\b/i, /\btemples?\b/i,
    /\bnile cruise/i, /\bfelucca/i, /\bsafari\b/i, /\bsnorkel/i, /\bplaces to (visit|see|go)\b/i, /\bthings to do\b/i,
    /جول(ة|ه|ات)/, /رحل(ة|ه|ات) (سياحي|نيلي)/, /مرشد سياحي/, /مزارات/, /(ال)?[أا]هرام/, /معابد/, /سفاري/,
    /\bgawl(a|ah|at)\b/i, /\bahramat\b/i,
    // Wider sightseeing talk. Each one is dropped when the question is about papers, so "where should I go to renew my
    // residence" or a tourist visa never brings a tour card.
    ...[
      /\bitinerar/i, /\b(best|top|famous|must[- ]see) (places|sites|spots)\b/i, /\bplaces\b.*\btourists?\b/i, /\bvacation\b/i, /\bhoneymoon\b/i, /\bballoon\b/i, /\b(diving|scuba)\b/i,
      /\btourist (attractions?|spots?|sites?|places?|destinations?|activities)\b/i,
      /\b(private|local|hire a|book a|need a) (driver|guide)\b/i,
      /\btrips? (around|across|through|within|to|in)\b/i,
      /\b(travel|travell?ing|tour|explore|exploring|see|seeing|discover|visit|visiting)\b.*\b(around|across|throughout|all over|in) egypt\b/i,
      /\b(around|across|throughout|all over) egypt\b.*\b(travel|travell?ing|tourist|see|explore|visit)/i,
      /\b(visit|visiting|see|seeing|explore|go to|trip to|travel to)\b.*\b(luxor|aswan|abu simbel|karnak|valley of the kings|sphinx|saqqara|siwa|dahab|sharm|hurghada|red sea|sinai|st\.? catherine|white desert|fayoum|nile|grand egyptian museum|egyptian museum)\b/i,
      /\bwhat (can|should) (i|we) (do|see|visit) (in|around|across|during)\b/i, /\bwhat to (see|visit)\b/i, /\bwhat to do (in|around)\b/i,
      /\bwhere (to|should i|should we|can i|can we) (go|visit|travel)\b/i, /\bplaces to (go|visit|see)\b/i,
      /سياحة/, /(أماكن|اماكن) (سياحية|للزيارة)/, /برنامج سياحي/, /(أزور|ازور|أزورها|ازورها|أسافر|اسافر|نزور)\s+(مصر|الأقصر|الاقصر|أسوان|اسوان|سيوة|دهب|شرم|الغردقة|سيناء|البحر الأحمر|أبو سمبل|ابو سمبل)/,
      /(أماكن|اماكن).*(أزور|ازور|أروح|اروح)/, /\b(sia7a|seya7a|siyaha)\b/i, /\b(azour|azor|azoor|azor) masr\b/i,
      // The plain ways a visitor asks, with no tour word and often no named sight.
      /\b(visit|visiting|coming to|come to|travell?ing to|travel to|trip to|holiday in|vacation in|going to)\b.*\b(egypt|cairo|giza|alexandria)\b/i,
      /\b(visit|visiting|see|seeing|go to|going to|tickets? (to|for))\b.*\b(giza|the pyramids|citadel|khan el khalili|islamic cairo|coptic cairo|(grand )?egyptian museum|museum)\b/i,
      /\bworth (visiting|seeing|a visit)\b/i, /\bbest time (to|for) (visit|travel|go)/i, /\bthere to (do|see)\b/i, /\bthings to (see|do)\b/i,
      /\bhow many days\b.*\b(egypt|cairo|luxor|aswan|alexandria)\b/i, /\b\d+ (days?|nights?|weeks?)\b.*\b(in|around) (egypt|cairo|luxor|aswan|alexandria|hurghada|sharm|dahab|siwa)\b/i,
      /\bexplor(e|ing)\b.*\begypt\b/i, /\begypt (trip|holiday|vacation|tour|itinerary|travel)\b/i, /\b(for|on) (a|my|our) holiday\b/i, /\bholiday (in|to|plans?)\b/i,
      /\b(family|kids|children)\b.*\b(trip|holiday|vacation)\b/i, /\btrips?\b.*\b(from|out of)\b.*\b(cairo|alexandria|luxor|aswan|hurghada|sharm)\b/i,
      /\b(cairo|luxor|aswan|alexandria|hurghada|sharm)\b.*\b(to)\b.*\b(cairo|luxor|aswan|alexandria|hurghada|sharm|siwa|dahab)\b.*\b(trip|tour)\b/i,
      /\b(new|first[- ]time) (tourist|visitor|traveller|traveler)\b/i, /\bfirst time (in|visiting|to) (egypt|cairo|luxor|aswan|alexandria)\b/i,
      /رحل(ة|ات).*(أسوان|اسوان|الأقصر|الاقصر|الغردقة|شرم|سيوة|دهب|الإسكندرية|الاسكندرية|القاهرة|سيناء|مصر|الأهرامات|الاهرامات)/, /رحل(ة|ات) (يوم|يومين|أسبوع)/,
      /(جاي|جاية|جايين|قادم|قادمة).*(إجازة|اجازة|زيارة|سياحة)/, /(إجازة|اجازة) (في|ل)\s*(مصر|القاهرة|الأقصر|أسوان|شرم|الغردقة)/,
      /تذكر(ة|ه)?.*(المتحف|الأهرامات|الهرم|معبد|الكرنك|القلعة)/, /تذاكر.*(المتحف|الأهرامات|الهرم|معبد|الكرنك|القلعة)/,
      /(أتفرج|اتفرج|أشوف|اشوف|أزور|ازور).*(معالم|مصر|الأهرامات|الاهرامات|القاهرة|الأقصر|الاقصر|أسوان|اسوان)/, /(مصر|القاهرة|الأقصر|الاقصر|أسوان|اسوان|الإسكندرية|شرم|الغردقة|دهب|سيوة).*(أشوف|اشوف|أزور|ازور|أتفرج|اتفرج)/,
      /برنامج.*(أيام|يوم|أسبوع).*(مصر|القاهرة|الأقصر|أسوان)/, /(سائح|سائحة|سياح) (جديد|جديدة)/, /أول مرة (في|ل)?\s*(مصر|القاهرة)/,
      /\b(re[h7]la|ra[h7]la|re[h7]lat)\b.*\b(masr|aswan|a2sr|2a3ora|luxor|ghardaa|sharm|siwa|dahab|iskandariya|cairo|qahira)\b/i,
      /\bazoro\b/i, /\b(a7sen|a7la|afdal) (makan|amaken)\b/i, /\bsa2[e3]?7 (gdeed|gdeda)\b/i,
    ].map(words => new RegExp(`^(?!.*(\\b(visa|residen\\w*|permit|passport|renew\\w*|licen[cs]e|embassy|tax|bank|customs|doctor|hospital|clinic|school|universit\\w*|court|police|ministry|office|lawyer|notary|employer|job|work|salary|rent\\w*|flat|apartment|insurance|pension|flights?|airport|stolen|sim)\\b|تأشير|إقام|اقام|جواز|تجديد|رخصة|سفارة|جمرك|ضريب|دكتور|مستشفى|محكمة|شرطة|وزارة|مكتب|محامي|وظيفة|أشتغل|اشتغل|شغل|مرتب|إيجار|شقة|تأمين|معاش|طيران|جامعة|مطار)).*(?:${words.source})`, words.flags)),
  ],
  // Learning Arabic: lessons, a course, a tutor, a school. Not "Arabic" alone ("does the clinic speak Arabic", an Arabic
  // translation), and not "عربية", which in Egyptian speech is a car. Dropped when the question also is about papers.
  'arabic-lessons': [
    /\b(learn|learning|study|studying|teach|teaching|master)\b.*\barabic\b/i, /\blearn\b.*\b(egyptian|masri)\b.*\b(dialect|language)\b/i,
    /\barabic (lessons?|classes|class|courses?|schools?|tutors?|teachers?|centres?|centers?|institutes?)\b/i, /\barabic language (school|course|classes|lessons|institute|centre|center)\b/i,
    /\blessons? in arabic\b/i,
    /(تعل[مي]م?|أتعلم|اتعلم|دروس|كورس|كورسات|دورة|دورات|مدرس[ةه]?|معلم|حصص)\s+(ال)?لغ[ةه]\s+(ال)?عربي[ةه]/,
    /(تعل[مي]م?|أتعلم|اتعلم|دروس|كورس|كورسات|دورة|دورات|مدرس[ةه]?|حصص)\s+(ال)?عربي(?![ء-ي])/,
    /(لغ[ةه]|اللغ[ةه])\s+(ال)?عربي[ةه]\s+(لل)?أجانب/, /\b(at3alem|et3alem|ta3alem|ta3lem|a3alem)\b.*\b(3arabi|3araby|arabic)\b/i,
  ].map(words => new RegExp(`^(?!.*(\\b(visa|residen\\w*|permit|passport|renew\\w*|licen[cs]e|embassy|tax|bank|customs)\\b|تأشير|إقام|اقام|جواز|تجديد|رخصة|سفارة|جمرك|ضريب)).*(?:${words.source})`, words.flags)),
};

/** The word topics a question is about. */
export function topicsIn(question: string): string[] {
  return Object.keys(WORD_TOPICS).filter(topic => WORD_TOPICS[topic].some(words => words.test(question)));
}

/**
 * The partners whose topics fit what is on screen: the id of a service the answer or steps come from, or a word
 * topic of the question. Never a whole topic of the catalogue: "Visas and residence" is passports and permits as
 * much as trips, so a card follows what was asked, not the shelf it sits on. In the owner's order, never more than
 * `most`, so a card stays a side note to the answer.
 */
export function partnersFor(partners: Partner[], services: { id: string }[], most = 1, question = ''): Partner[] {
  // Someone hurt or just robbed is never shown an advert.
  if (isUrgent(question)) return [];
  const wanted = new Set([...services.map(service => service.id), ...topicsIn(question)]);
  if (wanted.size === 0) return [];
  return partners.filter(partner => partner.topics?.some(topic => wanted.has(topic))).slice(0, most);
}
