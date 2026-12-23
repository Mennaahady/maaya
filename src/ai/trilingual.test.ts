import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { answerQuestion } from './answer';
import { answerLanguage } from './answer-language';
import { EVAL_CASES, EVAL_LANGUAGES } from './eval-questions';

/** With no model, what keywords alone find: this is what someone gets once the day's free AI questions are used. */
const knowledge = buildKnowledge(catalog, new Date('2026-12-17T10:00:00Z'));

describe('the same question in English, Arabic and Franco', () => {
  it('asks every topic all three ways, and names only real services', () => {
    const known = new Set(catalog.map(procedure => procedure.id));
    for (const item of EVAL_CASES) {
      for (const way of EVAL_LANGUAGES) expect(item[way].trim(), `${item.topic} ${way}`).not.toBe('');
      expect(item.ids.filter(id => !known.has(id)), item.topic).toEqual([]);
      // Franco is answered in Arabic, as the live site does.
      expect(answerLanguage(item.franco, 'en'), item.franco).toBe('ar');
    }
  });

  const rows = EVAL_CASES.flatMap(item => EVAL_LANGUAGES.map(way => ({ way, question: item[way], item })));
  it.each(rows)('$way: $question', async ({ question, item }) => {
    const language = answerLanguage(question, 'en');
    const answer = await answerQuestion({ question, language, audience: item.audience, knowledge, catalog });
    const first = answer.kind === 'sources-only' ? answer.passages[0]?.procedureId : answer.kind;
    if (item.ids.length === 0) expect(first).toBe('not-covered');
    else expect(item.ids).toContain(first);
  });
});

describe('sizes, codes and units are not Franco', () => {
  it.each(['Where can I get a 3x4 photo?', 'I need a 4x6cm photo', 'print it on a4 paper', 'does the 5g sim work', 'covid19 vaccine certificate', 'is 2gb enough', 'where can I send an mp3', 'my flight is at 8pm on the 3rd'])('%s', question => {
    expect(answerLanguage(question, 'ar')).toBe('en');
  });
  it.each(['3ayez agadded el beta2a', 'fein a2rab maktab sa7', 'ezay a3mel tawkeel', 'law sama7t 3andi so2al'])('still Franco: %s', question => {
    expect(answerLanguage(question, 'en')).toBe('ar');
  });
});

describe('Franco without digits is answered in Arabic', () => {
  it.each(['gensya masreya', 'shahadet gensya', 'tawkeel shamel', 'modad el eshterak', 'badal kaab amal', 'taghyeer el mehna fel kaab amal', 'e2amet da3wa madaneya', 'ayez tawkeel', 'katb ketab'])('%s', question => {
    expect(answerLanguage(question, 'en')).toBe('ar');
  });
  it.each(['how do I get a passport', 'I need a replacement ID', 'is the charity open', 'power of attorney for a bank'])('stays English: %s', question => {
    expect(answerLanguage(question, 'ar')).toBe('en');
  });
});
