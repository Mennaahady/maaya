// @vitest-environment node
/**
 * The real-model test: every question in eval-questions.ts, in English, Arabic and Franco, through the same agent,
 * router and one-step answer the site uses. It spends money, so it is skipped unless asked for:
 *   MAAYA_LIVE_EVAL=1     real calls, with ANTHROPIC_API_KEY or an `ant auth login` profile
 *   MAAYA_LIVE_EVAL=dry   no calls and no cost: a stand-in model, to check the test itself and estimate the price
 * The report is printed, and written to the file named by MAAYA_EVAL_OUT when that is set.
 */
import { writeFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { answerQuestion, NOT_COVERED_MARK, writtenIn, type AgentAnswer } from './answer';
import { answerLanguage } from './answer-language';
import { createAgentTurn, createComplete, createRoute } from './providers/anthropic';
import { buildContext } from './context';
import { EVAL_CASES, EVAL_LANGUAGES, EVAL_VERSION, FOLLOW_UPS, MULTI_CASES, type FollowUp } from './eval-questions';

const mode = process.env.MAAYA_LIVE_EVAL;

/** US dollars per million tokens: input, output, cache read, cache write. Check the price list before trusting a total. */
const PRICES: Record<string, [number, number, number, number]> = {
  'claude-haiku-5-5': [0.1, 0.5, 0.01, 0.125],
  'claude-opus-5-5': [4, 20, 0.2, 5],
};

type Usage = { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null };
const spent = new Map<string, { calls: number; dollars: number }>();
const record = (model: string, usage: Usage) => {
  const [input, output, read, write] = PRICES[model] ?? PRICES['claude-opus-5-5'];
  const row = spent.get(model) ?? { calls: 0, dollars: 0 };
  row.calls += 1;
  row.dollars += ((usage.input_tokens ?? 0) * input + (usage.output_tokens ?? 0) * output + (usage.cache_read_input_tokens ?? 0) * read + (usage.cache_creation_input_tokens ?? 0) * write) / 1e6;
  spent.set(model, row);
};

type Request = { model: string; messages: { content: unknown }[] };
/** What the models wrote, kept so an answer that was thrown away can still be read. */
const replies: { asked: string; text: string }[] = [];
/** The real client, or a stand-in that says it has nothing and counts about three characters to a token, uncached. */
function client(): Anthropic {
  const real = mode === 'dry' ? undefined : new Anthropic();
  const send = (beta: boolean) => async (request: Request) => {
    if (real) {
      const response = await (beta ? real.beta.messages.create(request as never) : real.messages.create(request as never)) as unknown as { model: string; usage: Usage };
      record(request.model, response.usage);
      const said = (response as unknown as { content: { type: string; text?: string }[] }).content.flatMap(block => (block.type === 'text' ? [block.text ?? ''] : [])).join('\n');
      if (said) replies.push({ asked: String(request.messages[0].content), text: said });
      return response;
    }
    record(request.model, { input_tokens: Math.ceil(JSON.stringify(request).length / 3), output_tokens: 500 });
    const text = request.model.includes('haiku') && !('tools' in request) ? '[]' : NOT_COVERED_MARK;
    return { model: request.model, stop_reason: 'end_turn', content: [{ type: 'text', text }] };
  };
  return { messages: { create: send(false) }, beta: { messages: { create: send(true) } } } as unknown as Anthropic;
}

const cited = (answer: AgentAnswer): string[] => {
  if (answer.kind === 'sources-only') return answer.passages.slice(0, 1).map(passage => passage.procedureId);
  if (answer.kind !== 'answer') return [];
  const ids = new Set(answer.citations.map(citation => citation.id));
  return [...new Set(answer.passages.filter(passage => ids.has(passage.sourceId)).map(passage => passage.procedureId))];
};

/** Right: an answer drawn from an expected service, or nothing where Ma'aya has nothing. */
const right = (ids: string[], answer: AgentAnswer) =>
  ids.length === 0 ? answer.kind === 'not-covered' : (answer.kind === 'answer' || answer.kind === 'sources-only') && cited(answer).some(id => ids.includes(id));

describe.skipIf(!mode)('the real models, in English, Arabic and Franco', () => {
  it('answers the question set', async () => {
    const api = client();
    const env = { ...process.env, MAAYA_AGENT_LOOP: undefined };
    const agent = createAgentTurn(env, api)!;
    const complete = createComplete(env, api)!;
    const route = createRoute(env, api)!;
    const knowledge = buildKnowledge(catalog, new Date());

    const jobs = [...EVAL_CASES, ...MULTI_CASES, ...FOLLOW_UPS].flatMap(item => EVAL_LANGUAGES.map(way => ({ item, way, question: item[way] })));
    const seconds: number[] = [];
    const calls: number[] = [];
    let written = 0;
    let wrongLanguage = 0;
    // MAAYA_EVAL_DIRECT=0 sends fee questions to the model too, to compare the two.
    const direct = process.env.MAAYA_EVAL_DIRECT !== '0';
    const rows: string[] = [];
    const score = Object.fromEntries(EVAL_LANGUAGES.map(way => [way, { right: 0, asked: 0 }]));
    let next = 0;
    // Four at a time: quick enough, and well inside a new key's limits.
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (next < jobs.length) {
        const index = next++;
        const { item, way, question } = jobs[index];
        const started = Date.now();
        let made = 0;
        const counted = <A extends unknown[], R>(call: (...args: A) => R) => (...args: A) => { made += 1; return call(...args); };
        const before = 'previous' in item ? { context: buildContext({ previous: (item as FollowUp).previous[way], about: [(item as FollowUp).after] }, catalog), about: [(item as FollowUp).after] } : {};
        const language = answerLanguage(question, 'en');
        const answer = await answerQuestion({ question, language, audience: item.audience, knowledge, catalog, agent: counted(agent), complete: counted(complete), route: counted(route), direct, ...before });
        seconds.push((Date.now() - started) / 1000);
        calls.push(made);
        if (answer.kind === 'answer') { written += 1; if (!writtenIn(answer.text, language)) wrongLanguage += 1; }
        const ok = right(item.ids, answer);
        score[way].asked += 1;
        if (ok) score[way].right += 1;
        const what = answer.kind === 'answer' ? answer.text : answer.kind === 'sources-only' || answer.kind === 'rejected' ? answer.reason : '';
        rows[index] = `${ok ? 'ok  ' : 'MISS'} ${way.padEnd(6)} ${item.topic}: ${question}\n     ${answer.kind} [${cited(answer).join(', ')}] ${((Date.now() - started) / 1000).toFixed(1)}s\n     ${what.replace(/\n/g, ' ⏎ ')}${what === 'as-written' ? replies.filter(reply => reply.asked.includes(`Question: ${question}`)).map(reply => `\n     thrown away: ${reply.text.replace(/\n/g, ' ⏎ ')}`).join('') : ''}`;
      }
    }));

    const total = [...spent.values()].reduce((sum, row) => sum + row.dollars, 0);
    const at = (values: number[], share: number) => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * share))];
    const summary = [
      `question set version ${EVAL_VERSION}, fee answers from the list: ${direct ? 'on' : 'off'}`,
      ...EVAL_LANGUAGES.map(way => `${way}: ${score[way].right} of ${score[way].asked} right`),
      // Counted as right above, but the person got the plain steps and not an answer.
      `fell back to plain steps: ${rows.filter(row => row.includes('\n     sources-only ')).length}`,
      `answers in the wrong language: ${wrongLanguage}`,
      `calls per question: ${(calls.reduce((sum, n) => sum + n, 0) / calls.length).toFixed(2)} (most ${Math.max(...calls)})`,
      `seconds per question: middle ${at(seconds, 0.5).toFixed(1)}, 95th percentile ${at(seconds, 0.95).toFixed(1)}`,
      `cost per written answer: $${written ? (total / written).toFixed(5) : '0'} (${written} written)`,
      ...[...spent].map(([model, row]) => `${model}: ${row.calls} calls, $${row.dollars.toFixed(3)}`),
      `total: $${total.toFixed(3)}${mode === 'dry' ? ' (estimate from a stand-in model, not a measurement)' : ''}`,
    ].join('\n');
    const report = `${rows.join('\n\n')}\n\n${summary}\n`;
    if (process.env.MAAYA_EVAL_OUT) writeFileSync(process.env.MAAYA_EVAL_OUT, report);
    process.stdout.write(`\n${summary}\n`);
    expect(rows).toHaveLength(jobs.length);
  }, 30 * 60_000);
});
