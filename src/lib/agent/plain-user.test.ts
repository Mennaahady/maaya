/** How people who type little and badly are served. Each case failed on the live site on 14 December 2026. */
import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { catalog } from '@/lib/procedures/catalog';
import { findIssues } from '@/lib/share/redaction';
import { buildKnowledge } from '@/lib/sources/knowledge';
import { answerLanguage } from './answer-language';
import { buildContext } from './context';
import { buildLoopSystem, runAgent, type Turn } from './loop';
import { buildRoutePrompt, routableEntries, routeQuestion } from './route';
import { isUrgent } from './urgent';

const knowledge = buildKnowledge(catalog, new Date('2026-12-09T10:00:00Z'));
const passage = knowledge.passages.find(item => item.audiences.length === 3)!;

describe('isUrgent', () => {
  it.each(['عملت حادثة اعمل ايه', 'i had car accident', 'i get sick where hospital', 'my friend bleeding help', 'fire in my flat', 'i cant breathe who i call', 'someone stole my phone', 'عايز اسعاف', 'تليفوني اتسرق'])('%s', question => {
    expect(isUrgent(question)).toBe(true);
  });
  it.each(['my visa finish soon', 'i got fired from job', 'how to renew my passport', 'عايز اجدد الاقامة', ''])('not: %s', question => {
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
