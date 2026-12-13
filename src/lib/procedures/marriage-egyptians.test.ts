import { describe, expect, it } from 'vitest';
import { isTrustedUrl } from '@/lib/sources/allowlist';
import { findProcedure } from './catalog';

const guide = () => {
  const procedure = findProcedure('marriage-egyptians');
  if (!procedure) throw new Error('missing marriage-egyptians');
  return procedure;
};
const english = () => guide().steps.map(step => step.text.en).join(' ');

describe('two Egyptians marrying', () => {
  it('cites trusted sites, dated the day they were read', () => {
    expect(guide().sources.length).toBeGreaterThan(0);
    for (const source of guide().sources) {
      expect(isTrustedUrl(source.url), source.url).toBe(true);
      expect([source.checkedAt, source.reviewBy]).toEqual(['2026-12-13', '2027-01-12']);
    }
  });

  it('states the age, the medical check, the witnesses and the papers for a second marriage', () => {
    expect(english()).toMatch(/18/);
    expect(english()).toMatch(/medical/i);
    expect(english()).toMatch(/witnesses/i);
    expect(english()).toMatch(/divorce certificate/i);
    expect(english()).toMatch(/death certificate/i);
  });

  it('says what it could not establish', () => {
    const gaps = guide().notEstablished.map(item => item.en).join(' ');
    expect(gaps).toMatch(/fee/i);
    expect(gaps).toMatch(/military/i);
    expect(gaps).toMatch(/Christian/);
  });
});
