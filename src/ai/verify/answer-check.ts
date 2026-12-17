/**
 * Fact verification: what a model wrote is checked against the passages it was given before anyone sees it.
 * Code decides here, not a model. Nothing in this folder may call one.
 */
import type { KnowledgeSource, Passage } from '@/knowledge/sources/knowledge';
import type { Language } from '../answer';
import { NOT_COVERED_MARK } from '../prompts';
import { numbersClaimed, numbersIn } from './numbers';

/** The page splits an answer at full stops. A line that ends on its source mark alone gets one, or it would run into the next. */
const closeLines = (text: string) => text.replace(/(?<![.!?؟۔]["'”’»)]*|[\]\s])((?:[ \t]*\[[^\[\]\s]+\])+)[ \t]*$/gm, '$1.');

/** Each number in the sentence is in what the sources it cites say, or in the question itself. */
function supported(sentence: string, { passages, question, sources }: Facts) {
  const cited = [...sentence.matchAll(/\[([^\[\]\s]+)\]/g)].map(match => match[1]);
  const claimed = numbersClaimed(sentence.replace(/\[[^\[\]\s]+\]/g, ' '));
  if (claimed.length === 0) return true;
  const known = new Set(numbersIn([
    question,
    ...passages.filter(passage => cited.includes(passage.sourceId)).flatMap(passage => [passage.text.en, passage.text.ar]),
    ...cited.flatMap(id => [sources?.[id]?.title?.en, sources?.[id]?.title?.ar, sources?.[id]?.publishedDate, sources?.[id]?.checkedAt]),
  ].filter(Boolean).join(' . ')));
  return claimed.every(number => known.has(number));
}

/** Most words are in the language asked for. Words are counted, so a name or an address in the other one does not matter. */
export function writtenIn(text: string, language: Language) {
  const words = text.replace(/\[[^\[\]\s]+\]/g, ' ').split(/\s+/);
  const arabic = words.filter(word => /[\u0621-\u064A]/.test(word)).length;
  const latin = words.filter(word => /[A-Za-z]/.test(word) && !/[\u0621-\u064A]/.test(word)).length;
  return language === 'ar' ? arabic >= latin : latin >= arabic;
}

/**
 * Check a model's reply before anyone sees it. It must cite at least one source, cite only sources it
 * was given, and cite one in every sentence. Anything else is thrown away, never shown.
 */
export type AnswerCheckFailure = 'empty' | 'no-marks' | 'unknown-id' | 'unmarked-sentence' | 'marker' | 'wrong-language' | 'unsupported-number';

/** What the figures in an answer are checked against. */
export type Facts = { passages: Passage[]; question: string; sources?: Record<string, Partial<Pick<KnowledgeSource, 'title' | 'publishedDate' | 'checkedAt'>>> };

export function checkAnswer(text: string, allowedSourceIds: string[], language?: Language, facts?: Facts): { ok: true; text: string; cited: string[] } | { ok: false; reason: AnswerCheckFailure } {
  // A sentence drawn from two sources is often marked once, as [a, b]. When every id in it was given, it is the
  // same as [a] [b], and it is written that way so each mark can be taken off before it is shown.
  // The page shows plain text, so bold marks would appear as asterisks.
  const trimmed = text.replaceAll('**', '').trim().replace(/\[([^\[\]]+)\]/g, (mark, inner: string) => {
    const ids = inner.split(/[,;،]\s*|\s+/).filter(Boolean);
    return ids.length > 1 && ids.every(id => allowedSourceIds.includes(id)) ? ids.map(id => `[${id}]`).join(' ') : mark;
  });
  if (!trimmed) return { ok: false, reason: 'empty' };
  // Half an answer and the mark for "nothing here" is not something to show.
  if (trimmed.includes(NOT_COVERED_MARK)) return { ok: false, reason: 'marker' };
  const marks = [...trimmed.matchAll(/\[([^\[\]\s]+)\]/g)].map(match => match[1]);
  if (marks.length === 0) return { ok: false, reason: 'no-marks' };
  if (marks.some(id => !allowedSourceIds.includes(id))) return { ok: false, reason: 'unknown-id' };
  // Read it the way it was meant: a list number is not a sentence, and a mark just after the full stop belongs to
  // the sentence before it. Only this copy is rearranged. What is shown is what the model wrote.
  const read = trimmed
    // "8 a.m. to 2 p.m." and "e.g." are not ends of sentences.
    .replace(/\b([aApP])\.[mM]\.(?=\s+[a-z0-9])/g, '$1m')
    .replace(/\b(e\.g|i\.e)\.(?=\s)/gi, '$1')
    // Nor are "no. 19680", "Mr. Ahmed" or "the U.S.".
    .replace(/\b(Mr|Mrs|Ms|Dr)\.(?=\s+[A-Z])/g, '$1')
    .replace(/\b(No|no|vs|approx)\.(?=\s+[a-z0-9])/g, '$1')
    .replace(/\b([A-Z])\.([A-Z])\.(?=\s)/g, '$1$2')
    .replace(/^[ \t]*(?:\d+[.)]|[-*•])[ \t]+/gm, '')
    .replace(/([.!?؟۔])["'”’»)]*((?:[ \t]*\[[^\[\]\s]+\])+)/g, ' $2$1');
  const sentences = read.split(/(?<=[.!?؟۔])\s+|\n+/).map(sentence => sentence.trim()).filter(Boolean);
  if (sentences.some(sentence => !/\[[^\[\]\s]+\][.!?؟۔]*$/.test(sentence))) return { ok: false, reason: 'unmarked-sentence' };
  if (language && !writtenIn(trimmed, language)) return { ok: false, reason: 'wrong-language' };
  if (facts && !sentences.every(sentence => supported(sentence, facts))) return { ok: false, reason: 'unsupported-number' };
  return { ok: true, text: closeLines(trimmed), cited: [...new Set(marks)] };
}
