import { categoryLabel } from '@/knowledge/procedures/categories';
import type { Procedure } from '@/knowledge/procedures/types';
import { CONCEPTS } from './concepts';

const UNSERVED = new Set(CONCEPTS.filter(concept => concept.unserved).map(concept => concept.id));

type Language = 'en' | 'ar';

const ARABIC = /[؀-ۿ]/;
export const isArabic = (text: string) => ARABIC.test(text);

/** Franco (Arabic in Latin letters) is searched with the English words, so its small words are set aside too. */
const FRANCO_STOP = ['ana', 'barra', 'ehna', 'ayez', 'ayza', '3ayez', '3ayza', 'aayez', '3awez', '3ayzin', 'me7tag', 'me7taga', 'me7tageen', 'mehtag', 'eh', 'el', 'we', 'fe', 'fel', 'fi', 'mn', 'men', 'msh', 'mesh', 'le', 'lel', 'meen', 'mnein', 'fein', 'feen', 'ezay', 'ezzay', 'kam', 'awy', 'bta3y', 'bta3ty', 'beta3y', 'beta3ty', 'da', 'de', '3al', '3ala', 'embare7', 'akhoya', 'o5ty', 'gedety', 'gedy', 'wara2', 'wara2y', 'wara2ha', 'matloob', 'a3mel', 'a3raf', 'a3rafha', '7ad', 'beya'];

const STOP: Record<Language, Set<string>> = {
  en: new Set([...FRANCO_STOP, 'yesterday', 'her', 'his', 'brother', 'sister', 'give', 'grandmother', 'grandfather', 'the', 'egypt', 'a', 'an', 'of', 'to', 'in', 'for', 'and', 'or', 'my', 'me', 'i', 'how', 'do', 'does', 'can', 'what', 'is', 'are', 'it', 'on', 'with', 'get', 'need', 'where', 'find', 'you', 'your', 'from', 'be', 'should', 'will', 'when', 'this', 'that', 'about', 'there', 'which', 'who', 'why', 'if', 'at', 'by', 'as', 'not', 'good', 'want', 'would', 'like', 'please', 'help', 'much', 'many', 'have', 'has', 'had', 'was', 'were', 'am', 'we', 'our', 'us', 'so', 'but', 'any', 'some', 'into', 'out', 'up', 'just', 'got', 'been', 'going', 'tell', 'know', 'way', 'way', 'one', 'new', 'ask', 'home', 'house', 'near', 'nearby', 'nearest', 'job', 'work', 'thing', 'sort', 'fix', 'handle', 'arrange', 'make', 'take', 'start', 'begin', 'apply', 'process', 'use', 'using', 'try', 'trying', 'wanna', 'doing', 'done', 'give', 'put', 'set', 'let', 'see', 'look', 'come', 'go', 'say', 'call', 'through', 'back', 'around', 'within', 'during', 'without', 'after', 'before', 'again', 'here', 'then', 'also', 'still', 'really', 'very', 'too', 'bring', 'tomorrow', 'rain', 'best', 'things', 'stuff', 'someone', 'person', 'people', 'time', 'today', 'now', 'cairo', 'a3mel', 'a3ml', 'ezay', 'ezzay', 'eh', '3ayez', '3awez', '3ayza', '3ayzeen', 'ana', 'fe', 'men', 'ba3d', '2abl', 'abl', 'bta3', 'bta3i', 'bta3y', 'bta3ty', 'bta3ti', 'bta3tk', 'bta3ha']),
  ar: new Set(['في', 'من', 'على', 'و', 'ان', 'انا', 'ايه', 'ازاي', 'هو', 'هي', 'عن', 'مع', 'لو', 'اللي', 'ده', 'دي', 'عايز', 'عايزه', 'محتاج', 'محتاجه', 'عايزين', 'ممكن', 'لازم', 'هل', 'ما', 'ماذا', 'كيف', 'اريد', 'عاوز', 'عاوزه', 'بقى', 'يعني', 'كده', 'دا', 'الى', 'الي', 'لي', 'ليا', 'عشان', 'علشان', 'اعمل', 'اعمله', 'اللى', 'فين', 'منين', 'امتى', 'امتي', 'كام', 'قبل', 'بعد', 'ولا', 'او', 'بس', 'ايش', 'ارجع', 'ارجّع', 'اظبط', 'ظبط', 'البيت', 'بيت', 'قريب', 'قريبه', 'اقرب', 'القاهره', 'قاهره', 'بتاع', 'بتاعي', 'بتاعه', 'بتاعتي', 'بتاعها', 'بتاعنا', 'ليه', 'جاي', 'جايه', 'معايا', 'جدي', 'جدتي', 'امبارح', 'كان', 'وكان', 'محتاجين', 'اوي', 'غالي', 'غاليه', 'اخويا', 'اختي']),
};

/** Make Arabic spellings comparable: no diacritics or tatweel, one form of alef, ya and ta marbuta. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    // Arabic punctuation (the question mark, comma and the rest) sits in the same block as the letters.
    .replace(/[\u0609\u060A\u060C\u060D\u061B\u061D\u061E\u061F\u066A\u066B\u066C\u066D\u06D4]/g, ' ')
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

function stemEn(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function stemAr(word: string): string {
  let w = word;
  for (const prefix of ['وال', 'بال', 'كال', 'فال', 'لل', 'ال']) {
    if (w.startsWith(prefix) && w.length - prefix.length >= 3) { w = w.slice(prefix.length); break; }
  }
  // "رخصتي", "بطاقتك", "شهادته": the ta marbuta turns into ta before a possessive. Put it back.
  const possessive = /(تي|تك|ته|تها|تنا|تهم)$/.exec(w);
  if (possessive && w.length - possessive[0].length >= 2) return `${w.slice(0, -possessive[0].length)}ه`;
  if (w.length > 4 && /(ها|هم|نا|كم)$/.test(w)) return w.slice(0, -2);
  if (w.length > 4 && /[يكه]$/.test(w)) return w.slice(0, -1);
  return w;
}

export function tokenize(text: string, language: Language): string[] {
  return normalize(text)
    .split(/[^a-z0-9؀-ۿ]+/)
    .filter(word => word.length >= 2 && !STOP[language].has(word))
    .map(word => (language === 'ar' ? stemAr(word) : stemEn(word)))
    .filter(word => word.length >= 2);
}

type Form = { id: string; tokens: string[] };
const FORMS: Record<Language, Form[]> = {
  en: CONCEPTS.flatMap(concept => concept.en.map(form => ({ id: concept.id, tokens: normalize(form).split(/[^a-z0-9]+/).filter(Boolean).map(stemEn) }))),
  ar: CONCEPTS.flatMap(concept => concept.ar.map(form => ({ id: concept.id, tokens: normalize(form).split(/\s+/).filter(Boolean).map(stemAr) }))),
};

const BY_LENGTH: Record<Language, Form[]> = {
  en: [...FORMS.en].sort((a, b) => b.tokens.length - a.tokens.length),
  ar: [...FORMS.ar].sort((a, b) => b.tokens.length - a.tokens.length),
};

/**
 * The ideas and the plain words in a piece of text. Ideas are prefixed `c:` and words `w:`. Longer phrases are
 * matched first and each word is used once, so «بطاقة تموين» is a ration card and not also an ID card, and
 * "speeding ticket" is one idea and not two unknown words. Words that belong to an idea are not kept as words.
 */
export function features(text: string, language: Language): Set<string> {
  const stem = language === 'ar' ? stemAr : stemEn;
  const words = normalize(text).split(/[^a-z0-9؀-ۿ]+/).filter(Boolean);
  const raw = words.map(stem);
  // Arabic joins one-letter words to what follows: «لابني» is "for my son". Each word is also tried without that letter.
  // «عالعربية» is «على العربية» said as one word.
  const alt = raw.map(token => {
    if (language !== 'ar') return token;
    if (token.length >= 7 && token.startsWith('عال')) return token.slice(3);
    return token.length >= 4 && 'لبوفك'.includes(token[0]) ? token.slice(1) : token;
  });
  const used = new Array<boolean>(raw.length).fill(false);
  const found = new Set<string>();
  for (const form of BY_LENGTH[language]) {
    const size = form.tokens.length;
    if (size === 0) continue;
    for (let start = 0; start <= raw.length - size; start += 1) {
      if (used.slice(start, start + size).some(Boolean)) continue;
      if (!form.tokens.every((token, offset) => raw[start + offset] === token || alt[start + offset] === token)) continue;
      found.add(`c:${form.id}`);
      for (let offset = 0; offset < size; offset += 1) used[start + offset] = true;
      break;
    }
  }
  raw.forEach((token, position) => {
    // «ومعايا», «وعايز»: a stop word with "and" or another one-letter word joined to it is still a stop word.
    // A stop word is also checked before stemming: «امتى» (when) would otherwise stem to «امه» (his mother).
    if (token.length < 3 || STOP[language].has(token) || STOP[language].has(words[position]) || (alt[position] !== token && STOP[language].has(alt[position]))) return;
    // A word that is part of an idea is also kept as an exact word (`x:`): matching the exact word as well is better evidence than the idea alone. It never counts against a question.
    found.add(used[position] ? `x:${token}` : `w:${token}`);
  });
  return found;
}

const exactKey = (text: string): string => normalize(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

type Index = { weights: Map<string, number>[]; idf: Map<string, number>; exact: Map<string, Set<number>> };
const indexes = new WeakMap<Procedure[], Partial<Record<Language, Index>>>();

const WEIGHT = { title: 3, keywords: 3, topic: 1, steps: 1 } as const;

function indexFor(catalog: Procedure[], language: Language): Index {
  const cached = indexes.get(catalog)?.[language];
  if (cached) return cached;
  const weights = catalog.map(procedure => {
    const map = new Map<string, number>();
    const add = (text: string, weight: number) => { for (const feature of features(text, language)) map.set(feature, Math.max(map.get(feature) ?? 0, weight)); };
    add(procedure.title[language], WEIGHT.title);
    add(procedure.keywords[language].join(' ; '), WEIGHT.keywords);
    add(categoryLabel(procedure.category)[language], WEIGHT.topic);
    // A preview has no step sentences to read: it carries what was found in them.
    if (procedure.searchFeatures) for (const feature of procedure.searchFeatures[language]) map.set(feature, Math.max(map.get(feature) ?? 0, WEIGHT.steps));
    else add(procedure.steps.map(step => step.text[language]).join(' . '), WEIGHT.steps);
    return map;
  });
  const df = new Map<string, number>();
  for (const map of weights) for (const feature of map.keys()) df.set(feature, (df.get(feature) ?? 0) + 1);
  const idf = new Map([...df].map(([feature, count]) => [feature, Math.max(0, Math.log(catalog.length / count))]));
  // A question that is exactly one of a service's own keywords is that service's question.
  const exact = new Map<string, Set<number>>();
  catalog.forEach((procedure, position) => {
    for (const keyword of procedure.keywords[language]) {
      const key = exactKey(keyword);
      if (key) exact.set(key, (exact.get(key) ?? new Set()).add(position));
    }
  });
  const index = { weights, idf, exact };
  indexes.set(catalog, { ...indexes.get(catalog), [language]: index });
  return index;
}

export type Hit = { procedure: Procedure; score: number };

/** An idea shared with a procedure is stronger evidence than one shared word. */
const IDEA_BONUS = 1.5;
/** A question equal to one of a service's keywords puts that service ahead of services that only share words with it. */
const EXACT_KEYWORD_BONUS = 50;
/** A hit must reach this score, and at least this share of the best score, to be listed. */
export const MIN_SCORE = 1.6;
const KEEP_SHARE = 0.7;
/** A hit must also account for this share of what was asked. A word the catalog has never seen counts against it, so 'passport renewal' does not land on the vehicle licence renewal. */
const MIN_COVERAGE = 0.25;
/** If this share of what was asked is made of ideas or words the catalog has never seen, nothing is returned. */
const MAX_UNKNOWN_SHARE = 0.65;

/**
 * Rank procedures for what someone typed, in English or Arabic (the script they typed decides). It compares
 * ideas as well as words, matches whole words only, and weighs rare words above common ones. Nothing matches
 * a question that shares nothing with the catalog.
 */
export function searchProcedures(catalog: Procedure[], query: string, language: Language = 'en'): Hit[] {
  const lang: Language = isArabic(query) ? 'ar' : language === 'ar' && !/[a-z]/i.test(query) ? 'ar' : 'en';
  const asked = features(query, lang);
  if (asked.size === 0) return [];
  const { weights, idf, exact } = indexFor(catalog, lang);
  const exactly = exact.get(exactKey(query));
  const unknown = Math.log(catalog.length);
  const counted = [...asked].filter(feature => !feature.startsWith('x:'));
  const total = counted.reduce((sum, feature) => sum + (idf.get(feature) ?? unknown), 0);
  const unseen = counted.filter(feature => !idf.has(feature)).length * unknown;
  if (total > 0 && unseen / total >= MAX_UNKNOWN_SHARE) return [];

  // Something we know people ask for but do not cover must be in the service's title or keywords, never just a passing mention.
  const mustHave = [...asked].filter(feature => feature.startsWith('c:') && UNSERVED.has(feature.slice(2)));

  // "Lost" alone names nothing. A stolen phone or passport must not land on the one card we can replace.
  const onlyLost = (matched: string[]) => matched.length === 1 && matched[0] === 'c:lost' && counted.length > 1;

  // After a theft, only a service that replaces something lost answers. One that merely mentions the thing does not.
  const theft = /\b(stole|stolen|steal|robbed|robbery|theft)\b|سرق/i.test(query);

  const scored = catalog
    .map((procedure, position) => {
      const matched: string[] = [];
      let score = 0;
      let covered = 0;
      let named = false;
      for (const feature of asked) {
        const weight = weights[position].get(feature);
        if (!weight) continue;
        const rarity = idf.get(feature) ?? 0;
        if (!feature.startsWith('x:')) { covered += rarity; matched.push(feature); }
        if (weight >= WEIGHT.title && rarity > 0) named = true;
        score += rarity * weight * (feature.startsWith('c:') ? IDEA_BONUS : 1);
      }
      const base = score;
      if (exactly?.has(position)) score += EXACT_KEYWORD_BONUS;
      return { procedure, score, base, coverage: total > 0 ? covered / total : 0, named: named && !onlyLost(matched) };
    })
    // What was asked must touch the service's title or keywords. Words that only meet in its steps ("all", "previous") are a passing mention, not the topic.
    .filter(hit => hit.named && hit.score >= MIN_SCORE && hit.coverage >= MIN_COVERAGE)
    .filter(hit => mustHave.every(feature => (weights[catalog.indexOf(hit.procedure)].get(feature) ?? 0) >= WEIGHT.title))
    .filter(hit => !theft || (weights[catalog.indexOf(hit.procedure)].get('c:lost') ?? 0) >= WEIGHT.title)
    .sort((a, b) => b.score - a.score);

  // The bonus only orders the list: who stays in it is judged without it.
  const best = Math.max(0, ...scored.map(hit => hit.base));
  return scored.filter(hit => hit.base >= best * KEEP_SHARE).map(({ procedure, score }) => ({ procedure, score }));
}
