import { describe, expect, it } from 'vitest';
import { searchProcedures } from '@/features/search/search';
import { isTrustedUrl } from '@/knowledge/sources/allowlist';
import { catalog, findProcedure } from './catalog';
import { evaluate, validateCatalog } from './evaluate';

const FRESH = new Date('2026-12-12T10:00:00Z');
const top = (query: string, language: 'en' | 'ar' = 'en') => searchProcedures(catalog, query, language).slice(0, 3).map(hit => hit.procedure.id);
const phone = () => {
  const procedure = findProcedure('phone-registration');
  if (!procedure) throw new Error('missing phone-registration');
  return procedure;
};

describe('registering a phone from abroad', () => {
  it('is in the catalog, cites trusted sites read on 17 December, and the catalog still passes its checks', () => {
    expect(validateCatalog(catalog)).toEqual([]);
    for (const source of phone().sources) {
      expect(isTrustedUrl(source.url), source.url).toBe(true);
      expect(source.checkedAt).toBe('2026-12-17');
    }
  });

  it('applies to everyone, since anyone may bring a phone', () => {
    for (const audience of ['egyptian', 'expat', 'tourist'] as const) expect(evaluate(phone(), {}, FRESH, audience).status).toBe('supported');
  });

  it('says how to pay and states no fee, which no official page gives', () => {
    const english = phone().steps.map(step => step.text.en).join(' ');
    expect(english).toContain('90 days');
    expect(english).toContain('IMEI');
    expect(english).toContain('15380');
    expect(phone().fees).toEqual([]);
    expect(english).not.toMatch(/\d+(\.\d+)?%/);
  });

  it.each([
    ['how do I register my phone in egypt'],
    ['my phone stopped working on my egyptian sim'],
    ['phone tax for imported phone'],
    ['how to pay the iphone tax'],
    ['telephony app imei'],
    ['el mobile beta3y et2afal ba3d ma gebto men barra, a3mel eh?'],
    ['tasgeel el mobile'],
  ])('is found for %s', query => expect(top(query)).toContain('phone-registration'));

  it.each([
    ['تسجيل الموبايل اللي جاي من بره'],
    ['رسوم الموبايل المستورد'],
    ['الموبايل اتقفل ومش شغال بالشريحة'],
    ['ازاي ادفع جمارك الموبايل'],
  ])('is found for %s', query => expect(top(query, 'ar')).toContain('phone-registration'));
});
