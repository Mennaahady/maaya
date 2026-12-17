/**
 * Every fee, time limit and count in an answer must be written in a passage of a source that sentence cites.
 * A real citation beside an invented number is the mistake that would cost someone most.
 */

/** Arabic and Persian digits as Latin ones, with thousands marks gone and the Arabic decimal mark as a point. */
const latinDigits = (text: string) => text
  .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
  .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
  .replace(/٫/g, '.')
  .replace(/(?<=\d)[,٬](?=\d{3}(?!\d))/g, '');

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, sixty: 60, ninety: 90,
  واحد: 1, اتنين: 2, اثنين: 2, تلاته: 3, ثلاثه: 3, تلات: 3, ثلاث: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, سبع: 7, تمانيه: 8, ثمانيه: 8, تمن: 8, تسعه: 9, تسع: 9, عشره: 10, عشر: 10,
  // The Arabic form for two of something is one word.
  يومين: 2, شهرين: 2, سنتين: 2, اسبوعين: 2, ساعتين: 2, مرتين: 2, صورتين: 2, نسختين: 2, سنه: 1, شهر: 1, يوم: 1, اسبوع: 1,
};
const UNIT = '(pounds?|egp|days?|weeks?|months?|years?|hours?|minutes?|copies|photos?|جنيه|يوم|ايام|اسبوع|اسابيع|شهر|شهور|اشهر|سنه|سنين|سنوات|ساعه|ساعات|صور|نسخ)';

const plain = (text: string) => latinDigits(text.toLowerCase()).replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');
const digits = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

/** Everything a source may be quoted as saying: its digits, and its numbers written as words. */
export function numbersIn(text: string): number[] {
  const clean = plain(text);
  return [...digits(clean), ...clean.split(/[^a-zء-ي]+/).flatMap(word => {
    const value = WORDS[word] ?? WORDS[word.replace(/^[وبل]/, '')];
    return value === undefined ? [] : [value];
  })];
}

/**
 * The numbers an answer states. A number written as a word counts only before a unit ("six months"), since
 * "one of the offices" and "يوم الاتنين" are not figures.
 */
export function numbersClaimed(sentence: string): number[] {
  const clean = plain(sentence);
  const spelled = [...clean.matchAll(new RegExp(`(?<![a-z\\u0621-\\u064A])([a-z\\u0621-\\u064A]+)[ -](?:ال)?${UNIT}(?![a-z\\u0621-\\u064A])`, 'g'))]
    .flatMap(match => (WORDS[match[1]] === undefined || match[1] === 'one' ? [] : [WORDS[match[1]]]));
  return [...digits(clean), ...spelled];
}
