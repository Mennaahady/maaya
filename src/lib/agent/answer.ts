import type { Audience } from '@/lib/audience/audience';
import type { Procedure } from '@/lib/procedures/types';
import { findIssues } from '@/lib/share/redaction';
import type { Knowledge, KnowledgeSource, Passage } from '@/lib/sources/knowledge';
import { searchProcedures } from '@/lib/search/search';
import { retrieve, retrieveFor } from '@/lib/sources/retrieve';
import { runAgent, type AgentTrace, type Turn } from './loop';
import { routeQuestion } from './route';
import { inTrouble } from './urgent';
import { directFee } from './direct';
import { numbersClaimed, numbersIn } from './numbers';
import { buildPrompt, NOT_COVERED_MARK } from './prompts';

export { buildPrompt, NOT_COVERED_MARK };

export type Language = 'en' | 'ar';

export const QUESTION_MAX = 500;
/** A model sometimes wraps the mark in a full stop, bold or a short sentence. With no source cited, it still means the same. */
export const saysNotCovered = (text: string): boolean => text.includes(NOT_COVERED_MARK) && !/\[[^\[\]\s]+\]/.test(text);

export type Citation = Pick<KnowledgeSource, 'id' | 'title' | 'publisher' | 'url' | 'checkedAt'>;

/** `nextNeedsPlus`: this was the locked website's free full answer of the day, so a follow-up needs Plus. */
export type AgentAnswer = { nextNeedsPlus?: boolean } & (
  /** The model summarised the passages. `passages` are what it was given, shown so the reader can check. */
  | { kind: 'answer'; text: string; citations: Citation[]; passages: Passage[]; /** Written by code from the fee list, not by a model. */ direct?: true }
  /** No model ran. The passages are shown as they are. */
  /** `plus-needed`, `plus-unchecked` and `as-written` are the locked website's: only the preview passages are given. */
  | { kind: 'sources-only'; reason: 'no-model' | 'model-error' | 'free-limit' | 'plus-needed' | 'plus-unchecked' | 'as-written'; citations: Citation[]; passages: Passage[]; /** With free-limit: how many AI questions a day a free account gets. */ perDay?: number }
  | { kind: 'not-covered' }
  | { kind: 'other-audience' }
  | { kind: 'rejected'; reason: 'empty' | 'too-long' | 'personal-details' | 'refused' });

/** Thrown before a model call that may not happen, such as when today's free AI question is used. Not a failure to log. */
export class ModelUnavailable extends Error {}

/** What a model call returns. `refused` is a safety stop, not an error. */
export type Complete = (request: { system: string; user: string }, options?: { signal: AbortSignal }) => Promise<{ text: string; refused: boolean }>;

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

export type AnswerInput = {
  question: string;
  language: Language;
  audience: Audience | null;
  knowledge: Knowledge;
  catalog: Procedure[];
  /** What the model is told besides the question: the person's previous question and the steps they marked done. Never used to find services. */
  context?: string;
  /** The services the previous answer came from. The one-step answer reads them when the question names no new subject. */
  about?: string[];
  /** Omit when no model is configured: the answer is then the passages alone. */
  complete?: Complete;
  /** False switches off the answers written straight from the fee list. */
  direct?: boolean;
  /** Omit to skip routing. Asked before the answer, to pick the services a question is about by meaning rather than by keywords. */
  route?: Complete;
  /** For a switched-on log of which services the router picked. It is never given the question. */
  onRoute?: (ids: string[], listed: boolean) => void;
  /** Omit to skip the agent. When set, the agent answers first; if it cannot finish, the steps below run as before. */
  agent?: Turn;
  /** For the switched-on log: which services the agent opened and how it ended. Never the question. */
  onAgentTrace?: (trace: AgentTrace) => void;
};

const cite = (source: KnowledgeSource): Citation => ({ id: source.id, title: source.title, publisher: source.publisher, url: source.url, checkedAt: source.checkedAt });

/** The written emergency numbers, shown as they are. Null when the catalogue has none for this person. */
export function helpNumbers(knowledge: Knowledge, audience: Audience | null): Extract<AgentAnswer, { kind: 'sources-only' }> | null {
  const found = retrieveFor(knowledge, ['help-numbers'], audience);
  if (found.status !== 'ok') return null;
  const citations = [...new Set(found.passages.map(passage => passage.sourceId))].map(id => cite(knowledge.sources[id]));
  return { kind: 'sources-only', reason: 'as-written', citations, passages: found.passages };
}

const THEFT = /\b(stole|stolen|steal|robbed|robbery|theft)\b|سرق/i;

/** After a theft the router offers anything that mentions the thing. Keep the numbers and what the words themselves name. */
function afterTheft(picked: string[], input: AnswerInput, question: string): string[] {
  if (!THEFT.test(question)) return picked;
  const named = new Set(['help-numbers', ...searchProcedures(input.catalog, question, input.language).map(hit => hit.procedure.id)]);
  return picked.filter(id => named.has(id));
}

/** Answer a question from the reviewed sources only. Every path that cannot be sure says so. */
export async function answerQuestion(input: AnswerInput): Promise<AgentAnswer> {
  const answer = await findAnswer(input);
  // Someone hurt or just robbed is never left with "nothing on this" or "that is for other people".
  const nothing = answer.kind === 'not-covered' || answer.kind === 'other-audience';
  return (nothing && inTrouble(input.question) && helpNumbers(input.knowledge, input.audience)) || answer;
}

async function findAnswer(input: AnswerInput): Promise<AgentAnswer> {
  const question = input.question.trim();
  if (!question) return { kind: 'rejected', reason: 'empty' };
  if (question.length > QUESTION_MAX) return { kind: 'rejected', reason: 'too-long' };
  // Nothing with an ID, phone or email in it goes to a model.
  if (findIssues({ question }).some(issue => issue.severity === 'fix')) return { kind: 'rejected', reason: 'personal-details' };

  const fee = input.direct === false ? null : directFee(input);
  if (fee) return fee;

  // Set when the agent said not covered without reading a single service: the router then gets a say.
  let unread = false;
  if (input.agent) {
    try {
      const answered = await runAgent({
        question, context: input.context, language: input.language, audience: input.audience, knowledge: input.knowledge, catalog: input.catalog, turn: input.agent,
        onTrace: trace => {
          unread = trace.outcome === 'not-covered' && trace.opened.length === 0;
          input.onAgentTrace?.(trace);
        },
      });
      if (answered && !(unread && input.route && input.complete)) return answered;
      if (!answered) console.error('[agent] loop gave up (status none)');
    } catch (error) {
      // Only the kind of failure is logged, never the question or the error text, which could repeat it. A model
      // that may not be called (today's free question is used) is not a failure: the steps below show the sources.
      if (!(error instanceof ModelUnavailable)) {
        const status = typeof (error as { status?: unknown })?.status === 'number' ? (error as { status: number }).status : 'none';
        console.error(`[agent] loop failed (status ${status})`);
      }
    }
  }

  let found = retrieve(input.knowledge, input.catalog, question, input.language, input.audience);
  // A small model may see what the question means better than keywords do. It only chooses among services that
  // already have reviewed passages, and the answer is built and checked exactly as before. When it picks nothing,
  // or fails, the keyword result stands.
  if (input.route && input.complete) {
    const picked = afterTheft(await routeQuestion({ question, knowledge: input.knowledge, catalog: input.catalog, route: input.route, onPicked: input.onRoute }), input, question);
    if (picked.length > 0) found = retrieveFor(input.knowledge, picked, input.audience);
    // A follow-up's own words ("what i pay?") match anything. With no new subject picked, it is about the last one.
    // Trouble is never a follow-up: someone robbed is not asking more about their visa.
    else if (input.about?.length && !inTrouble(question)) found = retrieveFor(input.knowledge, input.about, input.audience);
  }
  if (found.status === 'none') return { kind: 'not-covered' };
  if (found.status === 'other-audience') return { kind: 'other-audience' };

  const { passages } = found;
  const citations = [...new Set(passages.map(passage => passage.sourceId))].map(id => cite(input.knowledge.sources[id]));
  if (!input.complete) return { kind: 'sources-only', reason: 'no-model', citations, passages };

  let reply: { text: string; refused: boolean };
  try {
    reply = await input.complete(buildPrompt(question, input.language, passages, input.knowledge.sources, input.context));
  } catch {
    return { kind: 'sources-only', reason: 'model-error', citations, passages };
  }
  if (reply.refused) return { kind: 'rejected', reason: 'refused' };
  if (saysNotCovered(reply.text)) return { kind: 'not-covered' };

  const checked = checkAnswer(reply.text, [...new Set(passages.map(passage => passage.sourceId))], input.language, { passages, question, sources: input.knowledge.sources });
  if (!checked.ok) {
    console.error(`[agent] answer thrown away (${checked.reason})`);
    // The model's words are dropped, but the person still gets the checked steps rather than an error.
    return { kind: 'sources-only', reason: 'as-written', citations, passages };
  }
  return { kind: 'answer', text: checked.text, citations: checked.cited.map(id => cite(input.knowledge.sources[id])), passages };
}
