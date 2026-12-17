import { test, expect } from 'vitest';
import type { Passage } from '@/lib/sources/knowledge';
import { selectPassages } from '../sources/select';
import { checkGroundedAnswer } from './grounding';

function passage(id: string, procedureId: string, kind: Passage['kind'] = 'step'): Passage {
  return { id, procedureId, sourceId: procedureId, kind, audiences: [],
    text: procedureId === 'a' ? { en: 'Pay 1,250.50 EGP.', ar: 'ادفع ١٬٢٥٠٫٥٠ جنيه.' }
      : { en: 'Call 123.', ar: 'اتصل بـ١٢٣.' } };
}

const evidence = [passage('1', 'a', 'fee'), passage('2', 'b')];
const check = (text: string, language: 'en' | 'ar' = 'en') => checkGroundedAnswer(text, evidence, language);

test('accepts localized numbers and multiple citations', () => {
  expect(check('ادفع 1250.50 جنيه [a]. اتصل بـ۱۲۳ [b].', 'ar').ok).toBe(true);
  expect(check('Pay ١٢٥٠٫٥٠ and call 123 [a, b].').ok).toBe(true);
  expect(check('Call 123. [b]').ok).toBe(true);
});

test('rejects fabricated, partial and misattributed numbers', () => {
  for (const text of ['Call 12 [b].', 'Call 123 [a]. Pay 1250.50 [a].', 'Pay 1250 [a].', 'Call 999 [b].']) {
    expect(check(text)).toEqual({ ok: false, reason: 'unsupported-number' });
  }
  expect(check('ادفع ٥٠ جنيه [a].', 'ar').ok).toBe(false);
});

test('citation and coverage checks still apply', () => {
  expect(check('Call 123 [missing].').ok).toBe(false);
  expect(check('Trust me. Call 123 [b].').ok).toBe(false);
  expect(check('Call 123.').ok).toBe(false);
});

const guide = [...Array.from({ length: 14 }, (_, i) => passage(String(i), 'a')),
  passage('fee', 'a', 'fee'), passage('gap', 'a', 'not-established'), passage('other', 'b')];

test('keeps fees, limitations and the second service within the passage limit', () => {
  for (const question of ['How much?', 'بكام؟', 'بِكَام', 'bkam el passport']) {
    expect(selectPassages(guide, 5, question).map(p => p.id)).toEqual(['0', '1', 'fee', 'gap', 'other']);
  }
});

test('retains catalog order and does not mutate input', () => {
  const before = [...guide];
  expect(selectPassages(guide, 4).map(p => p.id)).toEqual(['0', '1', 'gap', 'other']);
  expect(selectPassages(guide, 20)).toEqual(before);
  expect(guide).toEqual(before);
});
