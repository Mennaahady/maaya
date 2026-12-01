import type { Audience } from '@/lib/audience/audience';
import type { Procedure } from '@/lib/procedures/types';
import type { Knowledge, Passage } from './knowledge';

type Language = 'en' | 'ar';

const STOP: Record<Language, Set<string>> = {
  en: new Set(['the', 'a', 'an', 'of', 'to', 'in', 'for', 'and', 'or', 'my', 'me', 'i', 'how', 'do', 'does', 'can', 'what', 'is', 'are', 'it', 'on', 'with', 'get', 'need']),
  ar: new Set(['في', 'من', 'على', 'و', 'ان', 'انا', 'ايه', 'ازاي', 'هو', 'هي', 'عن', 'مع', 'لو', 'اللي', 'ده', 'دي', 'عايز', 'عايزه', 'محتاج', 'محتاجه']),
};

/** Make Arabic spellings comparable: no diacritics or tatweel, one form of alef, ya and ta marbuta. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function tokens(text: string, language: Language): string[] {
  return normalize(text)
    .split(/[^a-z0-9؀-ۿ]+/)
    .map(word => (language === 'ar' && word.length > 3 && word.startsWith('ال') ? word.slice(2) : word))
    .filter(word => word.length >= 2 && !STOP[language].has(word));
}

export type Retrieval =
  | { status: 'ok'; passages: Passage[] }
  | { status: 'none' }
  | { status: 'other-audience' };

export const MAX_PASSAGES = 6;

/**
 * Find the passages that bear on a question. Plain word overlap, on purpose: it is predictable and
 * testable. A question that matches nothing returns 'none', and one that matches only passages meant
 * for another audience returns 'other-audience'. Neither lets the agent guess.
 */
export function retrieve(knowledge: Knowledge, catalog: Procedure[], question: string, language: Language, audience: Audience | null): Retrieval {
  const words = new Set(tokens(question, language));
  if (words.size === 0) return { status: 'none' };
  const asked = normalize(question);

  const topicMatch = new Set(
    catalog
      .filter(procedure => procedure.keywords[language].some(keyword => asked.includes(normalize(keyword))) || tokens(procedure.title[language], language).filter(word => words.has(word)).length >= 2)
      .map(procedure => procedure.id),
  );

  const scored = knowledge.passages
    .map(passage => {
      const overlap = tokens(passage.text[language], language).filter(word => words.has(word));
      const score = new Set(overlap).size + (topicMatch.has(passage.procedureId) ? 10 : 0);
      return { passage, score, relevant: topicMatch.has(passage.procedureId) || new Set(overlap).size >= 2 };
    })
    .filter(item => item.relevant)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return { status: 'none' };
  const fitting = scored.filter(item => !audience || item.passage.audiences.includes(audience));
  if (fitting.length === 0) return { status: 'other-audience' };
  return { status: 'ok', passages: fitting.slice(0, MAX_PASSAGES).map(item => item.passage) };
}
