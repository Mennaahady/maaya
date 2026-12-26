import { isArabic, tokenize } from '@/features/search/search';
import { groupOf, type PlaceGroup, type PlaceKind } from './types';

/**
 * Whether what someone typed asks for a place: "find me a plumber", "pharmacy near me", «عايز سباك». The words
 * are how people ask, in English and Egyptian Arabic, and are matched whole. They are search aids, never shown.
 * A word that is also about paperwork is spelled out ("police station", never just "police", which is more often
 * a police certificate; «فني كهربا», never «كهربا», which is more often the electricity account).
 */
export type PlaceChoice = PlaceKind | `group:${PlaceGroup}`;

const WORDS: { choice: PlaceChoice; en: string[]; ar: string[] }[] = [
  { choice: 'plumber', en: ['plumber', 'plumbers', 'plumbing'], ar: ['سباك', 'سباكين', 'سباكة'] },
  { choice: 'electrician', en: ['electrician', 'electricians'], ar: ['كهربائي', 'كهربجي', 'فني كهربا', 'فني كهرباء'] },
  { choice: 'carpenter', en: ['carpenter', 'carpenters'], ar: ['نجار', 'نجارين'] },
  { choice: 'hvac', en: ['ac repair', 'air conditioner', 'air conditioning', 'appliance repair', 'washing machine repair', 'fridge repair'], ar: ['تكييف', 'صيانة غسالة', 'صيانة تلاجة', 'صيانة ثلاجة', 'صيانة اجهزة'] },
  { choice: 'group:repair', en: ['repair person', 'handyman', 'home repair'], ar: ['صنايعي', 'صنايعية', 'صيانة البيت'] },
  { choice: 'cleaning', en: ['cleaning company', 'cleaning companies', 'apartment cleaning', 'carpet cleaning', 'cleaner', 'cleaners'], ar: ['شركة تنضيف', 'شركات تنضيف', 'شركة تنظيف', 'شركات تنظيف', 'تنضيف شقق', 'تنظيف شقق', 'تنضيف', 'تنظيف'] },
  { choice: 'domestic', en: ['nanny', 'nannies', 'nanny agency', 'maid', 'maids', 'housekeeper', 'housekeepers', 'babysitter', 'babysitters'], ar: ['مربية', 'مربيات', 'عمالة منزلية', 'خادمة', 'خادمه', 'خدامة', 'خدامه', 'جليسة اطفال', 'جليسة أطفال'] },
  { choice: 'pest', en: ['pest control', 'exterminator', 'exterminators', 'cockroach', 'cockroaches'], ar: ['مكافحة حشرات', 'رش حشرات', 'حشرات', 'صراصير'] },
  { choice: 'mover', en: ['movers', 'furniture movers', 'furniture removal'], ar: ['نقل عفش', 'نقل اثاث', 'نقل أثاث'] },
  { choice: 'laundry', en: ['laundry', 'laundries', 'dry cleaner', 'dry cleaners', 'dry cleaning'], ar: ['مغسلة', 'مغاسل', 'غسيل هدوم', 'دراي كلين'] },
  { choice: 'painter', en: ['painter', 'painters', 'house painter', 'house painters'], ar: ['نقاش', 'نقاشين', 'نقاشة'] },
  { choice: 'locksmith', en: ['locksmith', 'locksmiths'], ar: ['كوالين', 'مفتاحي', 'نسخ مفاتيح', 'تصليح كالون'] },
  { choice: 'group:home', en: ['household services'], ar: ['خدمات منزلية'] },
  { choice: 'mechanic', en: ['mechanic', 'mechanics', 'car repair'], ar: ['ميكانيكي', 'ميكانيكية'] },
  { choice: 'fuel', en: ['petrol station', 'gas station', 'fuel station', 'petrol'], ar: ['بنزينة', 'محطة بنزين'] },
  { choice: 'pharmacy', en: ['pharmacy', 'pharmacies', 'chemist'], ar: ['صيدلية', 'صيدليات', 'اجزخانة'] },
  { choice: 'hospital', en: ['hospital', 'hospitals'], ar: ['مستشفى', 'مستشفيات'] },
  { choice: 'clinic', en: ['clinic', 'clinics', 'doctor', 'doctors', 'dentist'], ar: ['عيادة', 'عيادات', 'دكتور', 'دكتورة', 'دكتور سنان'] },
  { choice: 'school', en: ['school', 'schools'], ar: ['مدرسة', 'مدارس'] },
  { choice: 'nursery', en: ['nursery', 'nurseries', 'kindergarten', 'daycare'], ar: ['حضانة', 'حضانات'] },
  { choice: 'university', en: ['university', 'universities', 'college'], ar: ['جامعة', 'جامعات'] },
  { choice: 'supermarket', en: ['supermarket', 'supermarkets', 'grocery', 'groceries'], ar: ['سوبر ماركت', 'سوبرماركت'] },
  { choice: 'kiosk', en: ['kiosk', 'kiosks', 'corner shop', 'corner shops', 'mini market', 'mini markets', 'convenience store', 'convenience stores'], ar: ['كشك', 'اكشاك', 'بقالة', 'ميني ماركت', 'مينى ماركت'] },
  { choice: 'bakery', en: ['bakery', 'bakeries'], ar: ['مخبز', 'مخابز'] },
  { choice: 'bank', en: ['bank', 'banks', 'atm', 'cash'], ar: ['بنك', 'بنوك', 'ماكينة فلوس', 'كاش', 'صراف'] },
  { choice: 'fawry', en: ['fawry'], ar: ['فوري'] },
  { choice: 'post', en: ['post office'], ar: ['مكتب بريد', 'مكتب البريد'] },
  { choice: 'police', en: ['police station'], ar: ['قسم شرطة', 'قسم الشرطة', 'نقطة شرطة'] },
  { choice: 'copy', en: ['copy shop', 'photocopy', 'print shop', 'printing shop'], ar: ['تصوير ورق', 'مكتبة تصوير', 'محل تصوير'] },
  { choice: 'hardware', en: ['hardware shop', 'hardware store'], ar: ['محل ادوات', 'حدايد وبويات'] },
];

/** Arabic joins one-letter words to what follows: «بمدرسة», «للحضانة». Each word is also tried without that letter. */
const variants = (word: string) => (word.length >= 4 && 'لبوف'.includes(word[0]) ? [word, word.slice(1)] : [word]);

const FORMS = {
  en: WORDS.flatMap(entry => entry.en.map(form => ({ choice: entry.choice, tokens: tokenize(form, 'en') }))),
  ar: WORDS.flatMap(entry => entry.ar.map(form => ({ choice: entry.choice, tokens: tokenize(form, 'ar') }))),
};

// «شغالة» is the everyday word for a housekeeper. It also means "working" («الصفحة شغالة»), and the search words cannot tell
// the two apart, so it counts only alone, as the plural «شغالات», or beside a word about hiring or a home.
const HOUSEKEEPER_ALONE = /^(?:ال)?شغال[ةه]$/;
const HOUSEKEEPER = /شغالات|(?:^|\s)(?:ال)?شغال[ةه](?:\s|$)/;
const HIRING = /عايز|محتاج|ادور|أدور|دور|مكتب|مكاتب|بالساعة|نضاف|تنضيف|تنظيف|منزل|بيت|شقة|شقه|اجيب|أجيب|هات|ترشيح|توصية/;
const housekeeperAsked = (query: string) => {
  const text = query.trim();
  return HOUSEKEEPER_ALONE.test(text) || /شغالات/.test(text) || (HOUSEKEEPER.test(text) && HIRING.test(text));
};

/** The kind of place, or group of kinds, that was asked for. Null when no place was asked for. */
export function placeIntent(query: string): PlaceChoice | null {
  const language = isArabic(query) ? 'ar' : 'en';
  const words = tokenize(query, language);
  const found: PlaceChoice[] = [];
  if (language === 'ar' && housekeeperAsked(query)) found.push('domestic');
  for (const form of FORMS[language]) {
    if (form.tokens.length === 0) continue;
    for (let start = 0; start <= words.length - form.tokens.length; start += 1) {
      if (form.tokens.every((token, offset) => variants(words[start + offset]).includes(token))) { found.push(form.choice); break; }
    }
  }
  const unique = [...new Set(found)];
  if (unique.length <= 1) return unique[0] ?? null;
  // "A school or a nursery" is the education group. Unrelated kinds: the first one listed.
  const groups = new Set(unique.map(choice => (choice.startsWith('group:') ? choice.slice(6) : groupOf(choice as PlaceKind))));
  return groups.size === 1 ? (`group:${[...groups][0]}` as PlaceChoice) : unique[0];
}
