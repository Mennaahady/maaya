import { describe, expect, it, vi } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { searchProcedures } from '@/features/search/search';
import { answerQuestion, type Complete } from './answer';
import { answerLanguage } from './answer-language';
import { buildContext } from './context';
import { EMERGENCIES, EVAL_CASES, EVAL_LANGUAGES, FOLLOW_UPS, MULTI_CASES } from './eval-questions';
import { isUrgent } from './urgent';

/** The parts of the question bank that need no model, so they run on every change and cost nothing. */
const ids = new Set(catalog.map(procedure => procedure.id));
const knowledge = buildKnowledge(catalog, new Date('2026-12-17T10:00:00Z'));

describe('the question bank', () => {
  it('names only services that exist', () => {
    const named = [...EVAL_CASES, ...MULTI_CASES, ...FOLLOW_UPS].flatMap(item => item.ids);
    expect(named.filter(id => !ids.has(id))).toEqual([]);
  });

  it.each(EMERGENCIES)('gives the numbers for: %s', question => {
    expect(isUrgent(question)).toBe(true);
  });

  it('answers every follow-up in the language it was asked in, with the subject passed on', () => {
    for (const item of FOLLOW_UPS) for (const way of EVAL_LANGUAGES) {
      expect(answerLanguage(item[way], 'en'), item[way]).toBe(way === 'en' ? 'en' : 'ar');
      expect(buildContext({ previous: item.previous[way], about: [item.after] }, catalog)).toContain(item.after);
    }
  });

  // Word search alone follows the lost passport and misses the residence permit in Arabic; only the model's own searches reach it.
  const BEYOND_WORD_SEARCH = ['lost passport and residence'];

  it('finds at least one expected service by words alone for two things asked at once, in English and Arabic', () => {
    for (const item of MULTI_CASES.filter(entry => !BEYOND_WORD_SEARCH.includes(entry.topic))) for (const way of ['en', 'ar'] as const) {
      expect(searchProcedures(catalog, item[way], way).some(hit => item.ids.includes(hit.procedure.id)), item[way]).toBe(true);
    }
  });

  it('says nothing from a source that has gone out of date, and calls no model about it', async () => {
    const stale = buildKnowledge(catalog, new Date('2028-01-01'));
    expect(stale.passages).toEqual([]);
    const complete = vi.fn<Complete>(async () => ({ text: 'x', refused: false }));
    const answer = await answerQuestion({ question: 'I lost my national ID card', language: 'en', audience: 'egyptian', knowledge: stale, catalog, complete });
    expect(['not-covered', 'sources-only']).toContain(answer.kind);
    expect(complete).not.toHaveBeenCalled();
  });

  it('never answers what Ma’aya has nothing on from the fee list', async () => {
    for (const item of EVAL_CASES.filter(entry => entry.ids.length === 0)) for (const way of EVAL_LANGUAGES) {
      const answer = await answerQuestion({ question: item[way], language: answerLanguage(item[way], 'en'), audience: item.audience, knowledge, catalog });
      expect(answer.kind === 'answer' && answer.direct, item[way]).toBeFalsy();
    }
  });
});
