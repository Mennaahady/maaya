import { describe, expect, it } from 'vitest';
import { checkAnswer } from '../answer';
import type { Passage } from '@/knowledge/sources/knowledge';

const passage = (sourceId: string, en: string, ar = 'x'): Passage => ({ id: `${sourceId}:p`, procedureId: 'p', sourceId, kind: 'step', audiences: ['egyptian'], text: { en, ar } });
const facts = (question = 'q', ...passages: Passage[]) => ({
  question,
  passages: passages.length ? passages : [
    passage('fee', 'The fee is EGP 1,050. Send 2 photos within three months.', 'الرسوم ١٬٠٥٠ جنيه، وصورتين خلال تلات شهور.'),
    passage('other', 'The office opens from 8 to 2.'),
  ],
});
const check = (text: string, language: 'en' | 'ar' = 'en', given = facts()) => checkAnswer(text, ['fee', 'other'], language, given);

describe('a number in an answer', () => {
  it('is refused when the cited passage does not have it, however good the citation', () => {
    expect(check('The fee is EGP 999999 [fee].')).toEqual({ ok: false, reason: 'unsupported-number' });
    expect(check('الرسوم ٩٩٩ جنيه [fee].', 'ar')).toEqual({ ok: false, reason: 'unsupported-number' });
    expect(check('You have six months [fee].')).toEqual({ ok: false, reason: 'unsupported-number' });
  });

  it('is refused when it belongs to a source the sentence does not cite', () => {
    expect(check('The fee is EGP 1050 [other].')).toEqual({ ok: false, reason: 'unsupported-number' });
  });

  it('passes however it is written', () => {
    for (const text of ['The fee is EGP 1,050 [fee].', 'The fee is EGP 1050.00 [fee].', 'Send two photos within 3 months [fee].']) expect(check(text).ok, text).toBe(true);
    for (const text of ['الرسوم ١٠٥٠ جنيه [fee].', 'ابعت ٢ صور خلال ٣ شهور [fee].', 'الرسوم 1,050 جنيه [fee].']) expect(check(text, 'ar').ok, text).toBe(true);
  });

  it('may repeat what the person said, and number a list', () => {
    expect(check('At 65 you still bring 2 photos [fee].', 'en', facts('I am 65, what do I bring?')).ok).toBe(true);
    expect(check('1. Send 2 photos [fee].\n2. Go from 8 to 2 [other].').ok).toBe(true);
  });

  it('does not mistake everyday words for numbers', () => {
    expect(check('One of the offices can help [other].').ok).toBe(true);
    expect(check('روح يوم الاتنين [other].', 'ar').ok).toBe(true);
  });

  it('may give the day the source was published or checked', () => {
    const given = { ...facts(), sources: { fee: { publishedDate: '2026-11-07', checkedAt: '2026-12-03' } } };
    expect(check('This was checked on 3 December 2026 [fee].', 'en', given).ok).toBe(true);
  });
});
