import { describe, expect, it, vi } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { previewProcedure } from '@/knowledge/procedures/preview';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { answerQuestion, checkAnswer, type Complete } from './answer';
import { directFee } from './direct';
import type { Turn } from './loop';

const NOW = new Date('2026-12-17T10:00:00Z');
const knowledge = buildKnowledge(catalog, NOW);
const ask = (question: string, language: 'en' | 'ar' = 'en', audience: 'egyptian' | 'expat' | 'tourist' | null = 'egyptian') => directFee({ question, language, audience, catalog, knowledge });
const services = (answer: ReturnType<typeof ask>) => [...new Set(answer?.passages.map(passage => passage.procedureId) ?? [])];

describe('a plain question about a fee', () => {
  it.each([
    ['how much is a new passport', 'en', ['passport-new']],
    ['how much to replace a lost passport?', 'en', ['passport-replacement']],
    ['passport fee', 'en', ['passport-new', 'passport-replacement']],
    ['how much to renew my national id', 'en', ['national-id-renew']],
    ['بطاقة الرقم القومي بكام', 'ar', ['national-id-renew', 'national-id-lost', 'national-id-damaged']],
    ['رسوم بدل فاقد البطاقة', 'ar', ['national-id-lost']],
    ['el passport el gedid bkam', 'ar', ['passport-new']],
    ['how much is a metro ticket', 'en', ['metro-tickets']],
    ['اشتراك المترو بكام', 'ar', ['metro-subscription']],
    ['what does an international driving permit cost', 'en', ['international-driving-permit']],
  ] as const)('%s', (question, language, ids) => {
    const answer = ask(question, language, question.includes('metro') ? null : 'egyptian');
    expect(services(answer)).toEqual(ids);
    expect(checkAnswer(answer!.text, answer!.citations.map(citation => citation.id), language, { passages: answer!.passages, question, sources: knowledge.sources }).ok).toBe(true);
  });

  it.each([
    'how much is rent in maadi', 'how much is a visa for egypt', 'how much is a ration card', 'how much is a tax card', 'how much is it',
    'how much is a new passport and what papers do I need', 'passport fee and how long does it take', 'بطاقتي اتسرقت بكام بدل الفاقد ومحتاج ايه',
    'how do I renew my passport', 'my passport was stolen, how much is a new one',
  ])('is left to the model when it is not that: %s', question => {
    expect(ask(question)).toBeNull();
  });

  it('is left to the usual path for someone the fee is not for, or when the source has gone out of date', () => {
    expect(ask('how much is a new passport', 'en', 'tourist')).toBeNull();
    expect(directFee({ question: 'how much is a new passport', language: 'en', audience: 'egyptian', catalog, knowledge: buildKnowledge(catalog, new Date('2028-01-01')) })).toBeNull();
  });

  it('gives nothing away to the locked website’s preview', () => {
    const previews = buildKnowledge(catalog.map(previewProcedure), NOW);
    expect(directFee({ question: 'how much is a new passport', language: 'en', audience: 'egyptian', catalog, knowledge: previews })).toBeNull();
  });

  it('calls no model at all, unless it is switched off', async () => {
    const complete = vi.fn<Complete>(async () => ({ text: 'NOT_COVERED', refused: false }));
    const agent = vi.fn<Turn>(async () => { throw new Error('down'); });
    const input = { question: 'how much is a new passport', language: 'en' as const, audience: 'egyptian' as const, knowledge, catalog, complete, route: complete, agent };
    expect(await answerQuestion(input)).toMatchObject({ kind: 'answer', direct: true });
    expect(complete).not.toHaveBeenCalled();
    expect(agent).not.toHaveBeenCalled();
    await answerQuestion({ ...input, direct: false });
    expect(agent).toHaveBeenCalled();
  });
});
