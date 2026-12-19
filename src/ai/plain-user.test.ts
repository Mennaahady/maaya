/** How people who type little and badly are served. Each case failed on the live site on 14 December 2026. */
import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { findIssues } from '@/features/share/redaction';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { answerQuestion, buildPrompt, NOT_COVERED_MARK } from './answer';
import { answerLanguage } from './answer-language';
import { buildContext } from './context';
import { handleAgentRequest } from './handler';
import { buildLoopSystem, runAgent, type Turn } from './loop';
import { buildRoutePrompt, routableEntries, routeQuestion } from './route';
import { isUrgent } from './urgent';

const knowledge = buildKnowledge(catalog, new Date('2026-12-09T10:00:00Z'));
const passage = knowledge.passages.find(item => item.audiences.length === 3)!;

describe('isUrgent', () => {
  it.each(['عملت حادثة اعمل ايه', 'i had car accident', 'i get sick where hospital', 'my friend bleeding help', 'fire in my flat', 'i cant breathe who i call', 'someone stole my phone', 'عايز اسعاف', 'تليفوني اتسرق', 'police man take my passport'])('%s', question => {
    expect(isUrgent(question)).toBe(true);
  });
  it.each(['do i take my passport to the police', 'my visa finish soon', 'i got fired from job', 'how to renew my passport', 'عايز اجدد الاقامة', ''])('not: %s', question => {
    expect(isUrgent(question)).toBe(false);
  });
});

describe('a passport number', () => {
  it('is stopped before it reaches the AI', () => {
    expect(findIssues({ question: 'my passport number is A12345678 help' })).toContainEqual(expect.objectContaining({ kind: 'number', severity: 'fix' }));
  });
  it('is not read as Franco-Arabic, so the reply stays in English', () => {
    expect(answerLanguage('my passport number is A12345678 help', 'en')).toBe('en');
    expect(answerLanguage('3ayez ageded el eqama', 'en')).toBe('ar');
  });
});

describe('a follow-up', () => {
  it('tells the model which service the last answer came from, and ignores ids we do not have', () => {
    const context = buildContext({ previous: 'my visa finish soon', about: ['tourist-stay-extension', 'made-up', 7] }, catalog);
    expect(context).toContain('tourist-stay-extension');
    expect(context).not.toContain('made-up');
  });

  it('asks the model once more when a reply carries no source, instead of throwing it away at once', async () => {
    const message = (stop: string, content: object[]) => ({ stop_reason: stop, content }) as unknown as Anthropic.Message;
    const replies = [
      message('end_turn', [{ type: 'text', text: 'Which part is hard?' }]),
      message('tool_use', [{ type: 'tool_use', id: 't1', name: 'open_service', input: { id: passage.procedureId } }]),
      message('end_turn', [{ type: 'text', text: `Go in person [${passage.sourceId}].` }]),
    ];
    const turn: Turn = async () => replies.shift()!;
    const result = await runAgent({ question: 'tell me easy', language: 'en', audience: 'expat', knowledge, catalog, turn });
    expect(result?.kind).toBe('answer');
  });

  it('asks for everyday words', () => {
    expect(buildLoopSystem('en', routableEntries(knowledge, catalog))).toContain('everyday words');
  });
});

describe('a badly written question', () => {
  it('is still to be matched', () => {
    expect(buildRoutePrompt('i want to work here', routableEntries(knowledge, catalog)).system).toMatch(/badly spelled/);
  });
  it('is asked about once more when the first pick is empty', async () => {
    const replies = ['[]', `["${passage.procedureId}"]`];
    const picked = await routeQuestion({ question: 'visa finish', knowledge, catalog, route: async () => ({ text: replies.shift() ?? '[]', refused: false }) });
    expect(picked).toEqual([passage.procedureId]);
  });
});

describe('the backup method on a follow-up', () => {
  const VISA = 'tourist-stay-extension';
  const source = knowledge.passages.find(item => item.procedureId === VISA)!.sourceId;
  const base = { question: 'what i pay?', language: 'en' as const, audience: 'tourist' as const, knowledge, catalog };
  const picks = (text: string) => async () => ({ text, refused: false });
  const answers = async () => ({ text: `Pay the fee [${source}].`, refused: false });
  const from = (answer: Awaited<ReturnType<typeof answerQuestion>>) => (answer.kind === 'answer' ? [...new Set(answer.passages.map(item => item.procedureId))] : answer.kind);

  it('reads from the service the last answer came from, not from whatever "pay" matches', async () => {
    expect(from(await answerQuestion({ ...base, about: [VISA], route: picks('[]'), complete: answers }))).toEqual([VISA]);
  });
  it('lets a new subject the topic picker finds win', async () => {
    let asked = '';
    await answerQuestion({ ...base, about: [VISA], route: picks('["electricity-bill"]'), audience: 'expat', complete: async prompt => { asked = prompt.user; return { text: NOT_COVERED_MARK, refused: false }; } });
    expect(asked).not.toContain(source);
  });
  it('is told which service it was by the request', async () => {
    const body = JSON.stringify({ question: 'what i pay?', language: 'en', audience: 'tourist', previous: 'my visa finish soon', about: [VISA, 'made-up'] });
    const response = await handleAgentRequest(new Request('http://localhost/api/agent', { method: 'POST', body }), { allow: async () => true, now: () => new Date('2026-12-09T10:00:00Z'), route: picks('[]'), complete: answers });
    expect(await response.json()).toMatchObject({ kind: 'answer' });
  });
  it('explains again when asked for easier words', () => {
    expect(buildPrompt('tell me easy', 'en', [passage], knowledge.sources, 'Their previous question was: visa').system).toMatch(/easier words/);
  });
});

describe('someone in trouble is never left with nothing', () => {
  const base = { language: 'en' as const, audience: 'tourist' as const, knowledge, catalog };
  const none = async () => ({ text: '[]', refused: false });
  const gives = async () => ({ text: NOT_COVERED_MARK, refused: false });
  const services = (answer: Awaited<ReturnType<typeof answerQuestion>>) => (answer.kind === 'sources-only' ? [...new Set(answer.passages.map(item => item.procedureId))] : answer.kind);

  it.each(['i had car accident', 'i get sick where hospital', 'someone stole my phone'])('%s shows the numbers when nothing answers', async question => {
    expect(services(await answerQuestion({ ...base, question, route: none, complete: gives }))).toEqual(['help-numbers']);
  });
  it('does so too when what was picked is for other people', async () => {
    const answer = await answerQuestion({ ...base, question: 'i had car accident', route: async () => ({ text: '["driving-licence-renew"]', refused: false }), complete: gives });
    expect(services(answer)).toEqual(['help-numbers']);
  });
  it('leaves other questions as they were', async () => {
    expect((await answerQuestion({ ...base, question: 'how do i adopt a penguin', route: none, complete: gives })).kind).toBe('not-covered');
  });
});

describe('on the locked website', () => {
  const ask = async (body: object, picks = '[]') => {
    const request = new Request('http://localhost/api/agent', { method: 'POST', body: JSON.stringify({ language: 'en', audience: 'tourist', ...body }) });
    const response = await handleAgentRequest(request, { allow: async () => true, now: () => new Date('2026-12-09T10:00:00Z'), route: async () => ({ text: picks, refused: false }), complete: async () => ({ text: NOT_COVERED_MARK, refused: false }), lock: { plus: async () => 'signed-out' as const, freeToday: async () => false, spendCredit: async () => false } });
    return response.json() as Promise<{ kind: string; reason?: string; passages: { procedureId: string }[] }>;
  };

  it('keeps a follow-up on its subject', async () => {
    const answer = await ask({ question: 'what i pay?', previous: 'my visa finish soon', about: ['tourist-stay-extension'] });
    expect([...new Set(answer.passages.map(item => item.procedureId))]).toEqual(['tourist-stay-extension']);
  });
  it.each(['someone stole my phone', 'i had car accident'])('does not treat %s as a follow-up', async question => {
    const answer = await ask({ question, previous: 'my visa finish soon', about: ['tourist-stay-extension'] });
    expect(answer.passages.map(item => item.procedureId)).not.toContain('tourist-stay-extension');
    expect(answer.passages[0].procedureId).toBe('help-numbers');
  });
  it('sells nothing to someone in trouble', async () => {
    const answer = await ask({ question: 'my passport was stolen' }, '["tourist-stay-extension"]');
    expect(answer.reason).toBe('as-written');
  });
});

describe('after a theft', () => {
  const picked = async (question: string, ids: string[]) => {
    const answer = await answerQuestion({ question, language: 'en', audience: null, knowledge, catalog, route: async () => ({ text: JSON.stringify(ids), refused: false }), complete: async () => { throw new Error('no model'); } });
    return 'passages' in answer ? [...new Set(answer.passages.map(item => item.procedureId))] : [];
  };
  it('does not show every guide that mentions the thing that was taken', async () => {
    expect(await picked('someone stole my phone', ['help-numbers', 'customs-restricted-items', 'phone-registration'])).toEqual(['help-numbers']);
    expect(await picked('someone stole my phone', ['customs-restricted-items'])).toEqual(['help-numbers']);
  });
  it('still offers the card that was in the wallet', async () => {
    expect(await picked('my wallet was stolen', ['help-numbers', 'national-id-lost'])).toEqual(['help-numbers', 'national-id-lost']);
  });
});
