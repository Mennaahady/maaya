import { isArabic } from '@/features/search/search';

/** Words that mark Egyptian Arabic written in Latin letters (Franco), when no number-letter (3, 2, 7…) gives it away. */
const FRANCO_WORDS = new Set([
  'ana', 'enta', 'enty', 'enti', 'ezay', 'ezzay', 'izay', 'eh', 'eih', 'leh', 'leeh', 'feen', 'fein', 'fen', 'emta', 'imta', 'mesh', 'msh', 'mish',
  'momken', 'mumkin', 'keda', 'kda', 'kaman', 'bas', 'ya3ni', 'yaani', 'delwa2ty', 'delwa2ti', 'dlw2ty', 'bokra', 'naharda', 'enaharda', 'awel',
  'aayez', 'ayez', 'aiz', 'aaiz', 'ayza', 'aayza', 'awez', 'awza', 'el', 'bta3', 'betaa', 'betaaty', 'ma3aya', 'maaya', 'wala', 'lazem', 'lazim',
  'tayeb', 'ahe', 'aho', 'ehna', 'howa', 'heya', 'dah', 'deh', 'ely', 'elly', 'illi', 'fe', 'fi', 'mn', 'ala', 'ba3d', 'abl', 'amal', 'ala', 'lel', 'wa',
]);

/**
 * Egyptian words in Latin letters that are not English words (taken from the Franco keywords of the services), so one of
 * them is enough: "shahadet gensya" or "tawkeel" alone is Franco, not English.
 */
const FRANCO_STRONG = new Set([
  'adad', 'agazet', 'agnabeya', 'agnaby', 'aregeya', 'asaset', 'atbara', 'awlad', 'badal', 'bonok', 'dawla', 'egar', 'eltagannos', 'esbat', 'eshterak',
  'estesna', 'estesnaeya', 'etwalad', 'etwaladet', 'fatoret', 'feesh', 'fesh', 'gawazat', 'gaysh', 'gensya', 'ghaz', 'iqama', 'kahraba', 'kaab', 'katb',
  'ketab', 'khargeya', 'madaneya', 'madrasa', 'maktab', 'masreya', 'masry', 'mehna', 'metgawza', 'modad', 'mosawghat', 'nafaqa', 'netgawez', 'omo',
  'qaid', 'qesm', 'rafadt', 'shahadet', 'shakwa', 'shamel', 'shefa', 'shehadet', 'shoghl', 'taghyeer', 'tahaqoq', 'talaq', 'tamween', 'tanseeq',
  'tansik', 'tanya', 'tarkib', 'tasdeeq', 'tashbeeh', 'tashbih', 'tawkeel', 'tawkil', 'tawsil', 'tawtheeq', 'wafedeen', 'wareth', 'weratha', 'wersa',
  'ta2meen', 'tazkera', 'beta2a', 'ruksha', 'rokhsa', 'gawaz', 'sayara', 'sayarat', 'fatora', 'fawatir', 'floos', 'masrouf', 'mostanadat', 'awraq',
]);

/** Paper and photo sizes, product codes and units mix digits with letters too. */
const NOT_A_SOUND = /^\d+x\d+[a-z]*$|^\d+(st|nd|rd|th|am|pm|h|k|m|s|g|d|gb|mb|tb|kg|km|cm|mm|ml|ghz)$|^[a-z]+\d{2,}$|^([abf][2-9]|g\d|mp3|mp4|co2|h2o|b2b|b2c|p2p)$/;

/** True for Egyptian Arabic in Latin letters: a word that mixes letters with the digits Franco uses for sounds, or two Franco words. */
export function isFranco(text: string): boolean {
  const words = text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
  if (words.some(word => /[a-z]/.test(word) && /[235789]/.test(word) && !/\d{3}/.test(word) && !NOT_A_SOUND.test(word))) return true;
  if (words.some(word => FRANCO_STRONG.has(word))) return true;
  return words.filter(word => FRANCO_WORDS.has(word)).length >= 2;
}

/**
 * The language to answer in is the language of the question: Arabic for Arabic letters or Franco, English for
 * other Latin letters. A question with no letters at all keeps the app's language.
 */
export function answerLanguage(question: string, language: 'en' | 'ar'): 'en' | 'ar' {
  if (isArabic(question) || isFranco(question)) return 'ar';
  if (/[a-z]/i.test(question)) return 'en';
  return language;
}
