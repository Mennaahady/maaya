import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { answerQuestion, NOT_COVERED_MARK, type Complete } from './answer';
import { buildLoopSystem, LOOP_TURNS, LOOP_TOOLS, OPEN_MAX, runAgent, type Turn } from './loop';
import { routableEntries } from './route';

const knowledge = buildKnowledge(catalog, new Date('2026-12-09T10:00:00Z'));
const entries = routableEntries(knowledge, catalog);
// A service everyone may read, and its first reviewed source.
const everyone = knowledge.passages.find(passage => passage.audiences.length === 3)!;
const SERVICE = everyone.procedureId;
const SOURCE = everyone.sourceId;
// A service whose passages are only for people who live here and are not Egyptian.
const expatOnly = knowledge.passages.find(passage => passage.audiences.length === 1 && passage.audiences[0] === 'expat')!.procedureId;
const base = { question: 'my wallet with my card was stolen', language: 'en' as const, audience: 'egyptian' as const, knowledge, catalog };

type Block = { type: 'text'; text: string } | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> };
const message = (stop: Anthropic.Message['stop_reason'], ...blocks: Block[]) =>
  ({ stop_reason: stop, content: blocks.map(block => (block.type === 'text' ? { ...block, citations: null } : block)) }) as unknown as Anthropic.Message;
const call = (id: string, name: string, input: Record<string, unknown>): Block => ({ type: 'tool_use', id, name, input });
const say = (text: string) => message('end_turn', { type: 'text', text });
/** A model that plays the given replies in order, and records what it was sent each time. */
const script = (...replies: Anthropic.Message[]) => {
  const seen: Parameters<Turn>[0][] = [];
  const turn: Turn = async request => {
    seen.push(structuredClone(request));
    const next = replies.shift();
    if (!next) throw new Error('no more replies');
    return next;
  };
  return { turn, seen };
};

describe('buildLoopSystem', () => {
  it('lists every service the agent may open, and keeps the question out so the prompt can be cached', () => {
    const system = buildLoopSystem('en', entries);
    for (const entry of entries) expect(system).toContain(`${entry.id} | ${entry.en} | ${entry.ar}`);
    expect(system).toContain(NOT_COVERED_MARK);
    expect(system).not.toContain(base.question);
  });

  it('asks for Egyptian Arabic when the question is in Arabic', () => {
    expect(buildLoopSystem('ar', entries)).toMatch(/Egyptian Arabic/);
  });

  it('treats violence and harassment as help questions and puts the emergency number first', () => {
    const system = buildLoopSystem('en', entries);
    expect(system).toContain('violence at home, abuse or harassment are help questions');
    expect(system).toContain('start with the emergency number');
  });

  it('says that "البطاقة" on its own means the national ID card, as people in Egypt use it', () => {
    expect(buildLoopSystem('en', entries)).toContain('"البطاقة" on its own means the national ID card');
  });
});

describe('LOOP_TOOLS', () => {
  it('offers two strict tools: search the services and open one', () => {
    expect(LOOP_TOOLS.map(tool => tool.name)).toEqual(['search_services', 'open_service']);
    for (const tool of LOOP_TOOLS) {
      expect(tool.strict).toBe(true);
      expect(tool.input_schema).toMatchObject({ additionalProperties: false });
    }
  });
});

describe('runAgent', () => {
  it('opens a service, then answers from its passages with every sentence cited', async () => {
    const { turn, seen } = script(
      message('tool_use', { type: 'text', text: 'Let me look.' }, call('t1', 'open_service', { id: SERVICE })),
      say(`Go to the office in person [${SOURCE}].`),
    );
    const result = await runAgent({ ...base, turn });
    expect(result).toMatchObject({ kind: 'answer', text: `Go to the office in person [${SOURCE}].` });
    if (result?.kind !== 'answer') throw new Error('expected an answer');
    expect(result.citations.map(citation => citation.id)).toEqual([SOURCE]);
    expect(new Set(result.passages.map(passage => passage.procedureId))).toEqual(new Set([SERVICE]));
    // The question goes in the first user message, the model's own turn goes back unchanged, and the
    // tool's answer comes back as one tool result naming the reviewed source ids.
    expect(seen[0].messages[0]).toEqual({ role: 'user', content: `The person asking said they are an Egyptian.\n\nQuestion: ${base.question}` });
    expect(seen[1].messages[1]).toMatchObject({ role: 'assistant', content: [{ type: 'text', text: 'Let me look.' }, { type: 'tool_use', id: 't1' }] });
    const results = seen[1].messages[2].content as Anthropic.ToolResultBlockParam[];
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ type: 'tool_result', tool_use_id: 't1' });
    expect(String(results[0].content)).toContain(`[${SOURCE}]`);
  });

  it('answers several tool calls from one turn in a single message', async () => {
    const { turn, seen } = script(
      message('tool_use', call('a', 'search_services', { query: 'national id' }), call('b', 'open_service', { id: SERVICE })),
      say(`Go to the office in person [${SOURCE}].`),
    );
    await runAgent({ ...base, turn });
    const results = seen[1].messages[2].content as Anthropic.ToolResultBlockParam[];
    expect(results.map(result => result.tool_use_id)).toEqual(['a', 'b']);
  });

  it('searches the services by keyword and returns ids with both titles', async () => {
    const { turn, seen } = script(message('tool_use', call('s', 'search_services', { query: 'national ID card lost' })), say(NOT_COVERED_MARK), say(NOT_COVERED_MARK));
    await runAgent({ ...base, turn });
    const found = String((seen[1].messages[2].content as Anthropic.ToolResultBlockParam[])[0].content);
    expect(found).toContain('national-id-lost | Replace a lost national ID card | بدل فاقد بطاقة الرقم القومي');
  });

  it('tells the model when a service does not exist, without failing the question', async () => {
    const { turn, seen } = script(message('tool_use', call('x', 'open_service', { id: 'made-up' })), say(NOT_COVERED_MARK), say(NOT_COVERED_MARK));
    expect(await runAgent({ ...base, turn })).toEqual({ kind: 'not-covered' });
    expect((seen[1].messages[2].content as Anthropic.ToolResultBlockParam[])[0]).toMatchObject({ is_error: true });
  });

  it('keeps a service meant for another reader out of the answer', async () => {
    const { turn, seen } = script(message('tool_use', call('e', 'open_service', { id: expatOnly })), say(NOT_COVERED_MARK), say(NOT_COVERED_MARK));
    await runAgent({ ...base, turn });
    const result = (seen[1].messages[2].content as Anthropic.ToolResultBlockParam[])[0];
    expect(result.is_error).toBe(true);
    expect(String(result.content)).toMatch(/another kind of reader/);
  });

  it(`stops opening services after ${OPEN_MAX}`, async () => {
    const ids = entries.slice(0, OPEN_MAX + 1).map(entry => entry.id);
    const { turn, seen } = script(message('tool_use', ...ids.map((id, index) => call(`o${index}`, 'open_service', { id }))), say(NOT_COVERED_MARK));
    await runAgent({ ...base, audience: null, turn });
    const results = seen[1].messages[2].content as Anthropic.ToolResultBlockParam[];
    expect(results[OPEN_MAX]).toMatchObject({ is_error: true });
    expect(String(results[OPEN_MAX].content)).toMatch(/Answer now/);
  });

  it('never shows an answer that cites a source it never opened, even after one more try', async () => {
    const { turn } = script(message('tool_use', call('t', 'open_service', { id: SERVICE })), say('You can do it online [made-up-source].'), say('You can do it online [made-up-source].'));
    // Null hands the question to the one-step answer, which has the same check.
    expect(await runAgent({ ...base, turn })).toBeNull();
  });

  it('says not covered when the model finds nothing after opening a service', async () => {
    const { turn } = script(message('tool_use', call('t', 'open_service', { id: SERVICE })), say(NOT_COVERED_MARK));
    expect(await runAgent({ ...base, turn })).toEqual({ kind: 'not-covered' });
  });

  it('sends the model back once to open the closest service when it gives up without opening any', async () => {
    const { turn, seen } = script(say(NOT_COVERED_MARK), message('tool_use', call('t', 'open_service', { id: SERVICE })), say(`Go in person [${SOURCE}].`));
    expect(await runAgent({ ...base, turn })).toMatchObject({ kind: 'answer' });
    expect(seen[1].messages.at(-1)).toMatchObject({ role: 'user', content: expect.stringMatching(/open the closest service/i) });
  });

  it('accepts not covered the second time, so a question nothing fits still ends', async () => {
    const { turn } = script(say(NOT_COVERED_MARK), say(NOT_COVERED_MARK));
    expect(await runAgent({ ...base, turn })).toEqual({ kind: 'not-covered' });
  });

  it('reports which services it searched and opened, and never the question', async () => {
    const trace = vi.fn();
    const { turn } = script(message('tool_use', call('s', 'search_services', { query: 'secret words' }), call('t', 'open_service', { id: SERVICE })), say(NOT_COVERED_MARK));
    await runAgent({ ...base, turn, onTrace: trace });
    expect(trace).toHaveBeenCalledWith({ opened: [SERVICE], searches: 1, turns: 2, outcome: 'not-covered' });
    expect(JSON.stringify(trace.mock.calls)).not.toContain('secret');
  });

  it('passes on a safety stop as refused', async () => {
    const { turn } = script(message('refusal'));
    expect(await runAgent({ ...base, turn })).toEqual({ kind: 'rejected', reason: 'refused' });
  });

  it(`gives up after ${LOOP_TURNS} turns, or on a reply cut off at the limit, so the caller can fall back`, async () => {
    const forever = Array.from({ length: LOOP_TURNS + 2 }, (_, index) => message('tool_use', call(`f${index}`, 'search_services', { query: 'id' })));
    const looping = script(...forever);
    expect(await runAgent({ ...base, turn: looping.turn })).toBeNull();
    expect(looping.seen).toHaveLength(LOOP_TURNS);
    expect(await runAgent({ ...base, turn: script(message('max_tokens', { type: 'text', text: 'Go' })).turn })).toBeNull();
  });
});

describe('answerQuestion with the agent', () => {
  const workflow: Complete = vi.fn(async () => ({ text: `From the workflow [${SOURCE}].`, refused: false }));

  it('uses the agent when it gives an answer, and never runs the old steps', async () => {
    const complete = vi.fn(workflow);
    const { turn } = script(message('tool_use', call('t', 'open_service', { id: SERVICE })), say(`Go in person [${SOURCE}].`));
    const result = await answerQuestion({ ...base, complete, agent: turn });
    expect(result).toMatchObject({ kind: 'answer', text: `Go in person [${SOURCE}].` });
    expect(complete).not.toHaveBeenCalled();
  });

  it('falls back to the old steps when the agent gives up or fails, and logs no question', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const complete = vi.fn(workflow);
    const failing: Turn = async () => { throw Object.assign(new Error(`about ${base.question}`), { status: 529 }); };
    await answerQuestion({ ...base, question: 'How do I replace a lost national ID card?', complete, agent: failing });
    expect(complete).toHaveBeenCalledOnce();
    expect(String(log.mock.calls[0][0])).toContain('[agent] loop failed (status 529)');
    expect(JSON.stringify(log.mock.calls)).not.toContain('wallet');
    log.mockRestore();
  });

  it('passes the trace on, so the switched-on log can show what the agent opened', async () => {
    const onAgentTrace = vi.fn();
    const { turn } = script(message('tool_use', call('t', 'open_service', { id: SERVICE })), say(`Go in person [${SOURCE}].`));
    await answerQuestion({ ...base, agent: turn, onAgentTrace });
    expect(onAgentTrace).toHaveBeenCalledWith({ opened: [SERVICE], searches: 0, turns: 2, outcome: 'answer' });
  });

  describe('a second opinion when the agent says not covered without reading anything', () => {
    const unread = () => script(say(NOT_COVERED_MARK), say(NOT_COVERED_MARK)).turn;
    const picks = (text: string): Complete => async () => ({ text, refused: false });

    it('answers from the service the router picks', async () => {
      const complete = vi.fn(workflow);
      const result = await answerQuestion({ ...base, agent: unread(), route: picks(JSON.stringify([SERVICE])), complete });
      expect(result).toMatchObject({ kind: 'answer', text: `From the workflow [${SOURCE}].` });
      expect(complete).toHaveBeenCalledOnce();
    });

    it('stays not covered, with no answering call, when neither the router nor the keywords find a service', async () => {
      const complete = vi.fn(workflow);
      expect(await answerQuestion({ ...base, question: 'what is the best recipe for koshari', agent: unread(), route: picks('[]'), complete })).toEqual({ kind: 'not-covered' });
      expect(complete).not.toHaveBeenCalled();
    });

    it('reads a stolen wallet as a lost ID card when the router picks nothing', async () => {
      const complete = vi.fn(workflow);
      for (const [question, language] of [['اتسرقت مني محفظتي فيها البطاقة', 'ar'], ['ضاعت محفظتي والبطاقة كانت فيها', 'ar'], ['someone stole my wallet with my ID in it', 'en']] as const) {
        complete.mockClear();
        await answerQuestion({ ...base, question, language, agent: unread(), route: picks('[]'), complete });
        expect(complete.mock.calls[0]?.[0].user, question).toContain('national-id-lost');
      }
    });

    it('is not asked when the agent read a service before saying not covered', async () => {
      const route = vi.fn(picks(JSON.stringify([SERVICE])));
      const { turn } = script(message('tool_use', call('t', 'open_service', { id: SERVICE })), say(NOT_COVERED_MARK));
      expect(await answerQuestion({ ...base, question: 'what is the best recipe for koshari', agent: turn, route, complete: workflow })).toEqual({ kind: 'not-covered' });
      expect(route).not.toHaveBeenCalled();
    });
  });

  it('never sends a question with personal details to the agent', async () => {
    const agent = vi.fn();
    expect(await answerQuestion({ ...base, question: 'my number is 01012345678', agent })).toEqual({ kind: 'rejected', reason: 'personal-details' });
    expect(agent).not.toHaveBeenCalled();
  });
});

describe('a reply that cites the service instead of its source', () => {
  // Seen from the real model, in Franco: it wrote [birth-certificate-first] and the answer was thrown away.
  const sourcesOf = (id: string) => new Set(knowledge.passages.filter(passage => passage.procedureId === id).map(passage => passage.sourceId));
  const pick = (count: (n: number) => boolean) => knowledge.passages.find(passage => passage.audiences.includes('egyptian') && count(sourcesOf(passage.procedureId).size))!.procedureId;

  it('is read as that source when the opened service has only one', async () => {
    const id = pick(n => n === 1);
    const [source] = sourcesOf(id);
    const { turn, seen } = script(message('tool_use', call('t1', 'open_service', { id })), say(`Go to the office [${id}].`));
    const result = await runAgent({ ...base, turn });
    expect(result).toMatchObject({ kind: 'answer', text: `Go to the office [${source}].`, citations: [{ id: source }] });
    expect(seen).toHaveLength(2);
  });

  it('is still refused when the service has several sources, since it does not say which', async () => {
    const id = pick(n => n > 1);
    const { turn } = script(message('tool_use', call('t1', 'open_service', { id })), say(`Go to the office [${id}].`), say(`Go to the office [${id}].`));
    expect(await runAgent({ ...base, turn })).toBeNull();
  });
});

describe('a reply in the wrong language', () => {
  it('is asked for once more in the right one', async () => {
    const { turn, seen } = script(
      message('tool_use', call('t1', 'open_service', { id: SERVICE })),
      say(`روح المكتب بنفسك [${SOURCE}].`),
      say(`Go to the office in person [${SOURCE}].`),
    );
    expect(await runAgent({ ...base, turn })).toMatchObject({ kind: 'answer', text: `Go to the office in person [${SOURCE}].` });
    expect(String(seen[2].messages.at(-1)!.content)).toContain('plain English');
  });
});
