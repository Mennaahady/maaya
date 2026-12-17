import { selectPassages } from './select';
import type { Audience } from '@/lib/audience/audience';
import type { Procedure } from '@/lib/procedures/types';
import { searchProcedures } from '@/lib/search/search';
import type { Knowledge, Passage } from './knowledge';

type Language = 'en' | 'ar';

const STOP: Record<Language, Set<string>> = {
  en: new Set(['the', 'a', 'an', 'of', 'to', 'in', 'for', 'and', 'or', 'my', 'me', 'i', 'how', 'do', 'does', 'can', 'what', 'is', 'are', 'it', 'on', 'with', 'get', 'need', 'where', 'find', 'you', 'your', 'from', 'be', 'should', 'will', 'when', 'this', 'that', 'about', 'there', 'which', 'who', 'why', 'if', 'at', 'by', 'as', 'not', 'good']),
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

/** A service must score at least this share of the best one to feed an answer. */
const CLOSE_TO_BEST = 0.8;

/** Most passages one question can bring in. The best-matching service comes first, so a long list never pushes it out. */
export const MAX_PASSAGES = 12;

/**
 * Find the passages that bear on a question: those of the services the search ranks for it, best service first.
 * A question that matches no service returns 'none', and one that matches only services meant for another
 * audience returns 'other-audience'. Neither lets the agent guess. Only reviewed passages exist here, so a
 * service whose source has expired contributes nothing.
 */
export function retrieve(knowledge: Knowledge, catalog: Procedure[], question: string, language: Language, audience: Audience | null): Retrieval {
  // Only services nearly as good as the best one: a looser neighbour would put unrelated steps in the answer.
  const all = searchProcedures(catalog, question, language);
  const hits = all.filter(hit => hit.score >= (all[0]?.score ?? 0) * CLOSE_TO_BEST);
  return passagesFor(knowledge, hits.map(hit => hit.procedure.id), audience, question);
}

/**
 * The passages of named services, first service first, with the same audience rule as a search. Used when a model
 * has picked the services: it can only name ids from the catalog, and the passages are still only reviewed ones.
 */
export function retrieveFor(knowledge: Knowledge, procedureIds: string[], audience: Audience | null, question = ''): Retrieval {
  return passagesFor(knowledge, procedureIds, audience, question);
}

function passagesFor(knowledge: Knowledge, procedureIds: string[], audience: Audience | null, question = ''): Retrieval {
  const rank = new Map(procedureIds.map((id, index) => [id, index]));

  const found = knowledge.passages
    .map((passage, order) => ({ passage, order, rank: rank.get(passage.procedureId) }))
    .filter((item): item is { passage: Passage; order: number; rank: number } => item.rank !== undefined)
    .sort((a, b) => a.rank - b.rank || a.order - b.order);

  if (found.length === 0) return { status: 'none' };
  const fitting = found.filter(item => !audience || item.passage.audiences.includes(audience));
  if (fitting.length === 0) return { status: 'other-audience' };
  return { status: 'ok', passages: selectPassages(fitting.map(item => item.passage), MAX_PASSAGES, question) };
}
