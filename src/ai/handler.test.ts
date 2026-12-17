import { describe, expect, it, vi } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import type Anthropic from '@anthropic-ai/sdk';
import type { Complete } from './answer';
import type { Turn } from './loop';
import { answerLanguage } from './answer-language';
import { createLimiter, handleAgentRequest } from './handler';

const NOW = () => new Date('2026-11-25T10:00:00Z');
const SOURCE = catalog[0].sources[0].id;
const ask = 'How do I do a remote power of attorney for cases?';
const post = (body: unknown, headers: Record<string, string> = {}) => new Request('http://localhost/api/agent', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
const open = { allow: () => true, now: NOW };

describe('handleAgentRequest', () => {
  it('answers from the sources and marks the response as not cacheable', async () => {
    const complete: Complete = async () => ({ text: `Sign in first [${SOURCE}].`, refused: false });
    const response = await handleAgentRequest(post({ question: ask, language: 'en', audience: 'egyptian' }), { ...open, complete });
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toMatchObject({ kind: 'answer' });
  });

  it('passes on the previous question and the steps marked done, and drops a previous question with personal details', async () => {
    const prompts: string[] = [];
    const complete: Complete = async prompt => { prompts.push(prompt.user); return { text: `Sign in first [${SOURCE}].`, refused: false }; };
    const procedure = catalog[0];
    await handleAgentRequest(post({ question: ask, language: 'en', previous: 'what do I need first?', progress: { procedureId: procedure.id, done: [procedure.steps[0].id] } }), { ...open, complete });
    expect(prompts[0]).toContain('Their previous question was: what do I need first?');
    expect(prompts[0]).toContain(`marked 1 of ${procedure.steps.length} done`);
    expect(prompts[0]).toContain(`The first step not done is: ${procedure.steps[1].text.en}`);
    await handleAgentRequest(post({ question: ask, language: 'en', previous: 'my ID is 29001011234567', progress: { procedureId: 'no-such-service', done: [] } }), { ...open, complete });
    expect(prompts[1]).not.toContain('previous question');
    expect(prompts[1]).not.toContain('saved the steps');
  });

  it('tells someone whose free questions are used about Plus, never that nothing is known', async () => {
    const agent: Turn = async () => { throw new Error('not reached'); };
    const complete: Complete = async () => ({ text: 'x', refused: false });
    const response = await handleAgentRequest(post({ question: 'zzqx wobble frobnicate', language: 'en' }), { ...open, complete, agent, access: async () => 'limit' });
    expect(await response.json()).toEqual({ kind: 'sources-only', reason: 'free-limit', citations: [], passages: [] });
    const told = await handleAgentRequest(post({ question: 'zzqx wobble frobnicate', language: 'en' }), { ...open, complete, agent, access: async () => 'limit', accountPerDay: 3 });
    expect(await told.json()).toEqual({ kind: 'sources-only', reason: 'free-limit', citations: [], passages: [], perDay: 3 });
  });

  it('answers in the language of the question: Arabic or Franco in Arabic, English in English, whatever the app sent', async () => {
    expect(answerLanguage('مواعيد الشهر العقاري ايه؟', 'en')).toBe('ar');
    expect(answerLanguage('notary hours', 'ar')).toBe('en');
    expect(answerLanguage('notary hours', 'en')).toBe('en');
    expect(answerLanguage('3ayez agadded el beta2a', 'en')).toBe('ar');
    expect(answerLanguage('ezay a3mel tawkeel', 'en')).toBe('ar');
    expect(answerLanguage('I lost my ID at 3pm', 'ar')).toBe('en');
    expect(answerLanguage('11:30', 'ar')).toBe('ar');
    const prompts: string[] = [];
    const complete: Complete = async prompt => { prompts.push(JSON.stringify(prompt)); return { text: `Sign in first [${SOURCE}].`, refused: false }; };
    const arabic = 'عايز اعمل توكيل عن بعد للقضايا';
    await handleAgentRequest(post({ question: arabic, language: 'en', audience: 'egyptian' }), { ...open, complete });
    await handleAgentRequest(post({ question: arabic, language: 'ar', audience: 'egyptian' }), { ...open, complete });
    expect(prompts).toHaveLength(2);
    expect(prompts[0]).toBe(prompts[1]);
  });

  it('shows the sources alone when no model is configured', async () => {
    const response = await handleAgentRequest(post({ question: ask, language: 'en', audience: null }), open);
    expect(await response.json()).toMatchObject({ kind: 'sources-only', reason: 'no-model' });
  });

  it('accepts a missing audience, and rejects an unknown one', async () => {
    expect((await handleAgentRequest(post({ question: ask, language: 'en' }), open)).status).toBe(200);
    expect((await handleAgentRequest(post({ question: ask, language: 'en', audience: 'wizard' }), open)).status).toBe(400);
  });

  it('rejects bad JSON, a missing question, an unknown language and a huge body', async () => {
    expect((await handleAgentRequest(post('{nope'), open)).status).toBe(400);
    expect((await handleAgentRequest(post({ language: 'en' }), open)).status).toBe(400);
    expect((await handleAgentRequest(post({ question: ask, language: 'fr' }), open)).status).toBe(400);
    expect((await handleAgentRequest(post({ question: 'x'.repeat(20_000), language: 'en' }), open)).status).toBe(413);
  });

  it('turns a caller away once they pass the limit, and does not call the model for them', async () => {
    const complete = vi.fn<Complete>().mockResolvedValue({ text: `Sign in first [${SOURCE}].`, refused: false });
    const allow = createLimiter(1, 60_000, () => 0);
    const request = () => post({ question: ask, language: 'en' }, { 'x-forwarded-for': '1.2.3.4' });
    expect((await handleAgentRequest(request(), { ...open, allow, complete })).status).toBe(200);
    complete.mockClear();
    expect((await handleAgentRequest(request(), { ...open, allow, complete })).status).toBe(429);
    expect(complete).not.toHaveBeenCalled();
  });
});

describe('handleAgentRequest routing', () => {
  const odd = 'qqqq zzzz xxxx';
  const pick = (id: string): Complete => async () => ({ text: JSON.stringify([id]), refused: false });
  const entry = catalog.find(procedure => procedure.id === 'power-of-attorney-remote') ?? catalog[0];
  const sourceId = entry.sources[0].id;
  const answerWith = (text: string): Complete => async () => ({ text, refused: false });

  it('routes a question the keyword search missed, then answers from the routed service', async () => {
    const response = await handleAgentRequest(post({ question: odd, language: 'en', audience: null }), { ...open, complete: answerWith(`Do this [${sourceId}].`), route: pick(entry.id) });
    expect(await response.json()).toMatchObject({ kind: 'answer' });
  });

  it('does not use up the free question on routing: access is asked once, for the answer, and a used-up day still shows the routed sources', async () => {
    const access = vi.fn(async () => 'limit' as const);
    const complete = vi.fn<Complete>();
    const response = await handleAgentRequest(post({ question: odd, language: 'en', audience: null }), { ...open, complete, route: pick(entry.id), access });
    expect(await response.json()).toMatchObject({ kind: 'sources-only', reason: 'free-limit' });
    expect(access).toHaveBeenCalledTimes(1);
    expect(complete).not.toHaveBeenCalled();
  });

  it('never routes when the AI summary is switched off or there is no answering model', async () => {
    const route = vi.fn<Complete>().mockResolvedValue({ text: '[]', refused: false });
    await handleAgentRequest(post({ question: odd, language: 'en' }), { ...open, complete: answerWith('x'), route, enabled: false });
    await handleAgentRequest(post({ question: odd, language: 'en' }), { ...open, route });
    expect(route).not.toHaveBeenCalled();
  });
});

describe('handleAgentRequest with the agent', () => {
  const entry = catalog.find(procedure => procedure.id === 'power-of-attorney-remote') ?? catalog[0];
  const sourceId = entry.sources[0].id;
  const said = (text: string) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text, citations: null }] }) as unknown as Anthropic.Message;
  const opens = { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't', name: 'open_service', input: { id: entry.id } }] } as unknown as Anthropic.Message;
  const answers: Turn = vi.fn<Turn>().mockResolvedValueOnce(opens).mockResolvedValueOnce(said(`Do this [${sourceId}].`));

  it('lets the agent answer, asks for access once, and does not run the old steps', async () => {
    const access = vi.fn(async () => 'free' as const);
    const complete = vi.fn<Complete>();
    const response = await handleAgentRequest(post({ question: ask, language: 'en', audience: null }), { ...open, complete, agent: answers, access });
    expect(await response.json()).toMatchObject({ kind: 'answer', text: `Do this [${sourceId}].` });
    expect(access).toHaveBeenCalledTimes(1);
    expect(complete).not.toHaveBeenCalled();
  });

  it('falls back to the old steps when the agent fails, still asking for access only once', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const access = vi.fn(async () => 'free' as const);
    const complete = vi.fn<Complete>().mockResolvedValue({ text: `Sign in first [${SOURCE}].`, refused: false });
    const agent: Turn = async () => { throw Object.assign(new Error('overloaded'), { status: 529 }); };
    const response = await handleAgentRequest(post({ question: ask, language: 'en', audience: 'egyptian' }), { ...open, complete, agent, access });
    expect(await response.json()).toMatchObject({ kind: 'answer' });
    expect(access).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it('never runs the agent once the free question is used, shows the sources, and logs nothing', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const agent = vi.fn<Turn>();
    const response = await handleAgentRequest(post({ question: ask, language: 'en', audience: 'egyptian' }), { ...open, complete: vi.fn<Complete>(), agent, access: async () => 'limit' });
    expect(await response.json()).toMatchObject({ kind: 'sources-only', reason: 'free-limit' });
    expect(agent).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('never runs the agent when the AI summary is switched off', async () => {
    const agent = vi.fn<Turn>();
    await handleAgentRequest(post({ question: ask, language: 'en' }), { ...open, complete: vi.fn<Complete>(), agent, enabled: false });
    expect(agent).not.toHaveBeenCalled();
  });
});

describe('createLimiter', () => {
  it('counts each caller separately and forgets old hits', () => {
    let t = 0;
    const allow = createLimiter(2, 1000, () => t);
    expect([allow('a'), allow('a'), allow('a'), allow('b')]).toEqual([true, true, false, true]);
    t = 1500;
    expect(allow('a')).toBe(true);
  });
});

describe('paying only for an answer that arrives', () => {
  const access = async (_request: Request, charge?: { hold?: string }) => { if (charge) charge.hold = 'h1'; return 'credit' as const; };
  const body = { question: ask, language: 'en', audience: 'egyptian', requestId: '11111111-1111-4111-8111-111111111111' };

  it.each([
    ['a written answer', `Sign in first [${SOURCE}].`, true],
    ['one thrown away', 'Sign in first.', false],
    ['nothing found', 'NOT_COVERED', false],
  ])('settles %s', async (_name, text, delivered) => {
    const settle = vi.fn(async () => {});
    await handleAgentRequest(post(body), { ...open, access, settle, complete: async () => ({ text, refused: false }) });
    expect(settle).toHaveBeenCalledExactlyOnceWith('h1', delivered);
  });

  it('releases when the model fails', async () => {
    const settle = vi.fn(async () => {});
    await handleAgentRequest(post(body), { ...open, access, settle, complete: async () => { throw new Error('down'); } });
    expect(settle).toHaveBeenCalledExactlyOnceWith('h1', false);
  });

  it('asks for nothing twice while the first is still being answered', async () => {
    const complete = vi.fn<Complete>();
    const response = await handleAgentRequest(post(body), { ...open, access: async () => 'running', complete });
    expect(response.status).toBe(409);
    expect(complete).not.toHaveBeenCalled();
  });
});

describe('the size of a request', () => {
  it('is counted in bytes and stops being read at the limit, whatever the headers say', async () => {
    let pulled = 0;
    const endless = new ReadableStream({ pull(controller) { pulled += 1; controller.enqueue(new Uint8Array(4096).fill(97)); } });
    const request = new Request('http://localhost/api/agent', { method: 'POST', body: endless, duplex: 'half' } as RequestInit & { duplex: 'half' });
    expect((await handleAgentRequest(request, open)).status).toBe(413);
    expect(pulled).toBeLessThan(8);
  });

  it('allows for Arabic, two bytes a letter, up to the limit', async () => {
    const body = (letters: number) => post({ question: ask, language: 'en', previous: 'س'.repeat(letters) });
    expect((await handleAgentRequest(body(5000), open)).status).toBe(200);
    expect((await handleAgentRequest(body(9000), open)).status).toBe(413);
  });
});
