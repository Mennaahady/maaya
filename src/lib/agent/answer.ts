import type { Audience } from '@/lib/audience/audience';
import type { Procedure } from '@/lib/procedures/types';
import { findIssues } from '@/lib/share/redaction';
import type { Knowledge, KnowledgeSource, Passage } from '@/lib/sources/knowledge';
import { searchProcedures } from '@/lib/search/search';
import { retrieve, retrieveFor } from '@/lib/sources/retrieve';
import { runAgent, type AgentTrace, type Turn } from './loop';
import { routeQuestion } from './route';
import { inTrouble } from './urgent';

export type Language = 'en' | 'ar';

export const QUESTION_MAX = 500;
/** What the model must write when the passages do not answer the question. */
export const NOT_COVERED_MARK = 'NOT_COVERED';

export type Citation = Pick<KnowledgeSource, 'id' | 'title' | 'publisher' | 'url' | 'checkedAt'>;

/** `nextNeedsPlus`: this was the locked website's free full answer of the day, so a follow-up needs Plus. */
export type AgentAnswer = { nextNeedsPlus?: boolean } & (
  /** The model summarised the passages. `passages` are what it was given, shown so the reader can check. */
  | { kind: 'answer'; text: string; citations: Citation[]; passages: Passage[] }
  /** No model ran. The passages are shown as they are. */
  /** `plus-needed`, `plus-unchecked` and `as-written` are the locked website's: only the preview passages are given. */
  | { kind: 'sources-only'; reason: 'no-model' | 'model-error' | 'free-limit' | 'plus-needed' | 'plus-unchecked' | 'as-written'; citations: Citation[]; passages: Passage[]; /** With free-limit: how many AI questions a day a free account gets. */ perDay?: number }
  | { kind: 'not-covered' }
  | { kind: 'other-audience' }
  | { kind: 'rejected'; reason: 'empty' | 'too-long' | 'personal-details' | 'refused' });

/** Thrown before a model call that may not happen, such as when today's free AI question is used. Not a failure to log. */
export class ModelUnavailable extends Error {}

/** What a model call returns. `refused` is a safety stop, not an error. */
export type Complete = (request: { system: string; user: string }) => Promise<{ text: string; refused: boolean }>;

export function buildPrompt(question: string, language: Language, passages: Passage[], sources: Record<string, KnowledgeSource>, context = ''): { system: string; user: string } {
  const system = [
    'You summarise published sources for people in Egypt. You are not an official source and you never speak for a government body.',
    'Use ONLY the numbered passages in the user message. Do not use anything else you know, and do not guess.',
    `Every sentence of your answer must end with the id of the source it comes from, in square brackets, for example [${passages[0]?.sourceId ?? 'source-id'}]. Use only the source ids given. Put each id in its own brackets, as [first-id] [second-id], never two in one.`,
    `If the passages do not answer the question, reply with exactly ${NOT_COVERED_MARK} and nothing else.`,
    'If a passage says something is not established, say that plainly instead of filling it in.',
    'If the person says what they have already done, or which steps they marked done, start from the next step and do not repeat the ones they finished.',
    ...(context ? [`If the person asks for easier words, or says they do not understand, explain the passages again very simply. That is not a reason to reply ${NOT_COVERED_MARK}.`] : []),
    'The reader may know little English or Arabic. Use everyday words and very short sentences, and explain any official word.',
    'Write short plain sentences only: no headings, no lists and no bold or other markdown. Never join two clauses with a dash. Put the source id before the full stop of each sentence.',
    'The person sees only your words, with the bracketed ids removed. Never mention a source or a page, and never tell them to open or read one.',
    `Write in ${language === 'ar' ? 'Egyptian Arabic' : 'plain English'}. Be short. Do not give legal advice and do not invent fees, dates, offices or documents.`,
  ].join('\n');

  const lines = passages.map((passage, index) => {
    const source = sources[passage.sourceId];
    return `${index + 1}. [${passage.sourceId}] (${source?.publisher[language] ?? ''}, checked ${source?.checkedAt ?? ''}) ${passage.text[language]}`;
  });
  return { system, user: `Passages:\n${lines.join('\n')}\n\n${context ? `${context}\n\n` : ''}Question: ${question}` };
}

/**
 * Check a model's reply before anyone sees it. It must cite at least one source, cite only sources it
 * was given, and cite one in every sentence. Anything else is thrown away, never shown.
 */
export type AnswerCheckFailure = 'empty' | 'no-marks' | 'unknown-id' | 'unmarked-sentence';

export function checkAnswer(text: string, allowedSourceIds: string[]): { ok: true; text: string; cited: string[] } | { ok: false; reason: AnswerCheckFailure } {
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
  return { ok: true, text: trimmed, cited: [...new Set(marks)] };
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
  if (reply.text.trim() === NOT_COVERED_MARK) return { kind: 'not-covered' };

  const checked = checkAnswer(reply.text, [...new Set(passages.map(passage => passage.sourceId))]);
  if (!checked.ok) {
    console.error(`[agent] answer thrown away (${checked.reason})`);
    // The model's words are dropped, but the person still gets the checked steps rather than an error.
    return { kind: 'sources-only', reason: 'as-written', citations, passages };
  }
  return { kind: 'answer', text: checked.text, citations: checked.cited.map(id => cite(input.knowledge.sources[id])), passages };
}
