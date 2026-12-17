import type Anthropic from '@anthropic-ai/sdk';
import type { Audience } from '@/features/audience/audience';
import type { Procedure } from '@/knowledge/procedures/types';
import { searchProcedures } from '@/features/search/search';
import type { Knowledge, Passage } from '@/knowledge/sources/knowledge';
import { retrieveFor } from '@/knowledge/sources/retrieve';
import { checkAnswer, saysNotCovered, type AgentAnswer, type Citation, type Language } from './answer';
import { routableEntries } from './route';
import { buildLoopSystem, CITE_AGAIN, NUMBERS_AGAIN, writeAgainIn, LOOK_FIRST, LOOP_TOOLS, OPEN_MAX } from './prompts';

export { buildLoopSystem, LOOP_TOOLS, OPEN_MAX };

/**
 * The agent: a model that decides for itself which services to look at. It can search the services and open one
 * to read its reviewed passages, as many times as it needs within the limits below, and then answers. The answer is
 * checked exactly like the one-step answer: it may cite only sources it opened, in every sentence.
 */

/** Most model turns for one question. A question that needs more falls back to the one-step answer. */
export const LOOP_TURNS = 5;
/** Most services a search returns. */
const SEARCH_MAX = 5;

/** One model turn. The caller sends the whole conversation each time; the model's own turns go back unchanged. */
export type Turn = (request: { system: string; tools: Anthropic.Tool[]; messages: Anthropic.MessageParam[] }, options?: { signal: AbortSignal }) => Promise<Pick<Anthropic.Message, 'content' | 'stop_reason'>>;

export type AgentInput = {
  question: string;
  /** The person's previous question and the steps they marked done, put before the question. */
  context?: string;
  language: Language;
  audience: Audience | null;
  knowledge: Knowledge;
  catalog: Procedure[];
  turn: Turn;
  /** Told, at the end, which services were opened, how many searches and turns it took, and how it ended. Never the question. */
  onTrace?: (trace: AgentTrace) => void;
};

export type AgentTrace = { opened: string[]; searches: number; turns: number; outcome: 'answer' | 'not-covered' | 'bad-answer' | 'refused' | 'gave-up' };

/** How the agent is told who is asking: some services are only for one kind of reader. */
const WHO: Record<Audience, string> = { egyptian: 'an Egyptian', expat: 'a foreigner living in Egypt', tourist: 'a tourist' };

const cite = (knowledge: Knowledge, id: string): Citation => {
  const source = knowledge.sources[id];
  return { id: source.id, title: source.title, publisher: source.publisher, url: source.url, checkedAt: source.checkedAt };
};

/** A model sometimes cites the service it opened instead of the source. With one source there is no doubt which it meant. */
function nameSources(text: string, opened: Map<string, Passage[]>) {
  return text.replace(/\[([^\[\]\s]+)\]/g, (mark, id) => {
    const sources = new Set(opened.get(id)?.map(passage => passage.sourceId));
    return sources.size === 1 ? `[${[...sources][0]}]` : mark;
  });
}

/**
 * Run the agent on one question. Returns null when it could not finish (too many turns, a reply cut off), so the
 * caller can fall back to the one-step answer. A model or network error is thrown for the same reason.
 */
export async function runAgent(input: AgentInput): Promise<AgentAnswer | null> {
  const entries = routableEntries(input.knowledge, input.catalog);
  const known = new Set(entries.map(entry => entry.id));
  const system = buildLoopSystem(input.language, entries);
  const opened = new Map<string, Passage[]>();
  let searches = 0;
  let turns = 0;
  const finish = <T extends AgentAnswer | null>(outcome: AgentTrace['outcome'], result: T): T => {
    input.onTrace?.({ opened: [...opened.keys()], searches, turns, outcome });
    return result;
  };

  const search = (query: string): Anthropic.ToolResultBlockParam['content'] => {
    const hits = searchProcedures(input.catalog, query, input.language).filter(hit => known.has(hit.procedure.id)).slice(0, SEARCH_MAX);
    if (hits.length === 0) return 'No service matches these words. Try other words, or answer NOT_COVERED.';
    return hits.map(hit => `${hit.procedure.id} | ${hit.procedure.title.en} | ${hit.procedure.title.ar}`).join('\n');
  };

  const open = (id: string): { content: string; error: boolean } => {
    if (!known.has(id)) return { content: `There is no service "${id}". Use an id from the list or from search_services.`, error: true };
    if (!opened.has(id) && opened.size >= OPEN_MAX) return { content: `You have opened ${OPEN_MAX} services, the most for one question. Answer now from what you opened, or answer NOT_COVERED.`, error: true };
    const found = retrieveFor(input.knowledge, [id], input.audience);
    if (found.status === 'other-audience') return { content: 'This service is for another kind of reader, not the person asking. Do not use it.', error: true };
    if (found.status === 'none') return { content: 'This service has no reviewed passages right now. Do not use it.', error: true };
    opened.set(id, found.passages);
    const lines = found.passages.map(passage => {
      const source = input.knowledge.sources[passage.sourceId];
      return `[${passage.sourceId}] (${source?.publisher[input.language] ?? ''}, checked ${source?.checkedAt ?? ''}) ${passage.text[input.language]}`;
    });
    return { content: lines.join('\n'), error: false };
  };

  const run = (block: Anthropic.ToolUseBlock): Anthropic.ToolResultBlockParam => {
    const args = (block.input ?? {}) as Record<string, unknown>;
    if (block.name === 'search_services' && typeof args.query === 'string') {
      searches += 1;
      return { type: 'tool_result', tool_use_id: block.id, content: search(args.query) };
    }
    if (block.name === 'open_service' && typeof args.id === 'string') {
      const result = open(args.id);
      return { type: 'tool_result', tool_use_id: block.id, content: result.content, ...(result.error ? { is_error: true } : {}) };
    }
    return { type: 'tool_result', tool_use_id: block.id, content: `Unknown tool or input for "${block.name}".`, is_error: true };
  };

  const before = [input.audience ? `The person asking said they are ${WHO[input.audience]}.` : '', input.context ?? ''].filter(Boolean);
  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: [...before, `Question: ${input.question}`].join('\n\n') }];
  let lookedAgain = false;
  let citedAgain = false;
  for (let turn = 0; turn < LOOP_TURNS; turn += 1) {
    turns += 1;
    const reply = await input.turn({ system, tools: LOOP_TOOLS, messages });
    if (reply.stop_reason === 'refusal') return finish('refused', { kind: 'rejected', reason: 'refused' });
    if (reply.stop_reason === 'tool_use') {
      // The model's turn goes back as it came, thinking included, and every tool answer goes in one message.
      messages.push({ role: 'assistant', content: reply.content });
      const calls = reply.content.filter((block): block is Anthropic.ToolUseBlock => block.type === 'tool_use');
      messages.push({ role: 'user', content: calls.map(run) });
      continue;
    }
    if (reply.stop_reason !== 'end_turn') return finish('gave-up', null);

    const text = reply.content.flatMap(block => (block.type === 'text' ? [block.text] : [])).join('\n').trim();
    if (saysNotCovered(text)) {
      // Giving up without reading anything is asked to look once: the list shows titles only.
      if (opened.size === 0 && !lookedAgain) {
        lookedAgain = true;
        messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: LOOK_FIRST });
        continue;
      }
      return finish('not-covered', { kind: 'not-covered' });
    }
    const passages = [...opened.values()].flat();
    const checked = checkAnswer(nameSources(text, opened), [...new Set(passages.map(passage => passage.sourceId))], input.language, { passages, question: input.question, sources: input.knowledge.sources });
    if (!checked.ok) {
      if (!citedAgain && text) {
        citedAgain = true;
        messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: checked.reason === 'wrong-language' ? writeAgainIn(input.language) : checked.reason === 'unsupported-number' ? NUMBERS_AGAIN : CITE_AGAIN });
        continue;
      }
      // Only why it failed is logged, never the answer, which could repeat the question.
      console.error(`[agent] answer thrown away (${checked.reason})`);
      // Twice without proper sources: the one-step answer gets its turn, under the same check.
      return finish('bad-answer', null);
    }
    return finish('answer', { kind: 'answer', text: checked.text, citations: checked.cited.map(id => cite(input.knowledge, id)), passages });
  }
  return finish('gave-up', null);
}
