import { describe, expect, it } from 'vitest';
import { buildPrompt, checkAnswer } from './answer';

const ID = 'digital-egypt-national-id-lost-2026-12-06';
const check = (text: string) => checkAnswer(text, [ID]).ok;

describe('the ways a model really writes its citations', () => {
  it('accepts the reply the live site threw away: marks after the full stop, a numbered list, a quoted name', () => {
    const reply = `You can get a replacement for a lost national ID card without going anywhere, and it will be delivered to your address. [${ID}]\n\n1. Use the Digital Egypt service called "Replace a lost national ID card." [${ID}]\n2. Accept the terms and conditions, then sign in. [${ID}]\n\nNo required documents are listed for this service. [${ID}] The fee, how long it takes, how long delivery takes, and which conditions apply are not established. [${ID}]`;
    expect(checkAnswer(reply, [ID])).toEqual({ ok: true, text: reply, cited: [ID] });
  });

  it('accepts the same in Arabic and with bullets', () => {
    expect(check(`- سجّل الدخول؟ [${ID}]\n- اقبل الشروط. [${ID}]`)).toBe(true);
    expect(check(`• Sign in [${ID}].`)).toBe(true);
  });

  it('still throws away a sentence with no citation of its own', () => {
    expect(check(`The fee is 50 pounds. Sign in first. [${ID}]`)).toBe(false);
    expect(check(`Sign in first. [${ID}] The fee is 50 pounds.`)).toBe(false);
    expect(check(`1. Sign in. [${ID}]\n2. Pay 50 pounds.`)).toBe(false);
    expect(check(`Here is what to do:\n1. Sign in. [${ID}]`)).toBe(false);
  });
});

describe('marks and abbreviations an English reply uses', () => {
  const OTHER = 'cbe-know-your-rights-2026-12-14';
  it('takes two sources in one mark as two marks, and shows them that way', () => {
    const result = checkAnswer(`Go to your branch at once [${ID}, ${OTHER}].`, [ID, OTHER]);
    expect(result).toEqual({ ok: true, text: `Go to your branch at once [${ID}] [${OTHER}].`, cited: [ID, OTHER] });
    expect(checkAnswer(`Call them [${ID};${OTHER}].`, [ID, OTHER]).ok).toBe(true);
  });

  it('still throws away a mark that joins a source it was not given', () => {
    expect(checkAnswer(`Call them [${ID}, made-up-source].`, [ID]).ok).toBe(false);
    expect(checkAnswer(`Call them [${ID},made-up-source].`, [ID])).toEqual({ ok: false, reason: 'unknown-id' });
  });

  it('does not end a sentence at no., Mr. or U.S.', () => {
    expect(check(`Call the hotline, no. 19680 [${ID}].`)).toBe(true);
    expect(check(`Ask Mr. Ahmed at the desk [${ID}].`)).toBe(true);
    expect(check(`Cards from the U.S. work too [${ID}].`)).toBe(true);
  });

  it('still throws away a closing line with no source', () => {
    expect(checkAnswer(`Go to the branch [${ID}]. I hope this helps.`, [ID])).toEqual({ ok: false, reason: 'unmarked-sentence' });
    expect(check(`Go to Tahrir St. Bring your ID [${ID}].`)).toBe(false);
  });
});

describe('what the model is asked for', () => {
  it('is plain sentences: a heading carries no source, and its asterisks would be shown as typed', () => {
    expect(buildPrompt('q', 'ar', [], {}).system).toContain('no headings, no lists and no bold or other markdown');
  });
});
