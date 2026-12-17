import type { Passage } from '@/lib/sources/knowledge';

export const NUMBER_RULE = 'Copy numbers exactly from the passage you cite in that sentence. Do not calculate, convert, or use numbers from the question or source metadata.';

// Compare complete numeric tokens, including decimals. This checks presence, not meaning.
function numbers(text: string): string[] {
  const normalized = text.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .replace(/٫/g, '.').replace(/(\d)[,٬](?=\d{3}(?!\d))/g, '$1');
  return normalized.match(/\d+(?:\.\d+)?/g) ?? [];
}

// Only passages actually shown to the model count, even if another service shares a source.
export function checkGroundedAnswer(text: string, passages: Passage[], language: 'en' | 'ar') {
  const evidence = new Map<string, Set<string>>();
  for (const passage of passages) {
    const values = evidence.get(passage.sourceId) ?? new Set<string>();
    for (const value of numbers(passage.text[language])) values.add(value);
    evidence.set(passage.sourceId, values);
  }
  return checkAnswer(text, [...evidence.keys()], evidence);
}

/**
 * Check a model's reply before anyone sees it. It must cite at least one source, cite only sources it
 * was given, and cite one in every sentence. Anything else is thrown away, never shown.
 */
export type AnswerCheckFailure = 'empty' | 'no-marks' | 'unknown-id' | 'unmarked-sentence' | 'unsupported-number';

export function checkAnswer(text: string, allowedSourceIds: string[], evidence?: Map<string, Set<string>>): { ok: true; text: string; cited: string[] } | { ok: false; reason: AnswerCheckFailure } {
  // A sentence drawn from two sources is often marked once, as [a, b]. When every id in it was given, it is the
  // same as [a] [b], and it is written that way so each mark can be taken off before it is shown.
  const trimmed = text.trim().replace(/\[([^\[\]]+)\]/g, (mark, inner: string) => {
    const ids = inner.split(/[,;،]\s*|\s+/).filter(Boolean);
    return ids.length > 1 && ids.every(id => allowedSourceIds.includes(id)) ? ids.map(id => `[${id}]`).join(' ') : mark;
  });
  if (!trimmed) return { ok: false, reason: 'empty' };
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
  if (evidence) {
    for (const sentence of sentences) {
      const ids = [...sentence.matchAll(/\[([^\[\]\s]+)\]/g)].map(match => match[1]);
      const claims = numbers(sentence.replace(/\[[^\[\]]+\]/g, ' '));
      if (claims.some(value => !ids.some(id => evidence.get(id)?.has(value)))) {
        return { ok: false, reason: 'unsupported-number' };
      }
    }
  }
  return { ok: true, text: trimmed, cited: [...new Set(marks)] };
}
