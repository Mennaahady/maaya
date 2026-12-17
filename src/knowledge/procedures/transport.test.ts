import { describe, expect, it } from 'vitest';
import { searchProcedures } from '@/features/search/search';
import { isTrustedUrl } from '@/knowledge/sources/allowlist';
import { catalog, findProcedure } from './catalog';

const top = (query: string, language: 'en' | 'ar') => searchProcedures(catalog, query, language).slice(0, 3).map(hit => hit.procedure.id);
const get = (id: string) => {
  const procedure = findProcedure(id);
  if (!procedure) throw new Error(`missing ${id}`);
  return procedure;
};

describe('metro guides', () => {
  it('cite the metro company, read on 17 December', () => {
    for (const id of ['metro-tickets', 'metro-subscription']) {
      expect(get(id).category).toBe('transport');
      for (const source of get(id).sources) {
        expect(isTrustedUrl(source.url), source.url).toBe(true);
        expect(source.url).toContain('cairometro.gov.eg');
        expect(source.checkedAt).toBe('2026-12-17');
      }
    }
  });

  it('give the single ticket fares the company posts', () => {
    expect(get('metro-tickets').fees.map(fee => fee.amountEgp)).toEqual([10, 12, 15, 20, 5, 6, 8, 10, 5]);
  });

  it.each([
    ['metro ticket price', 'en', 'metro-tickets'],
    ['how much is the metro', 'en', 'metro-tickets'],
    ['metro subscription', 'en', 'metro-subscription'],
    ['student metro card', 'en', 'metro-subscription'],
    ['تذكرة المترو بكام', 'ar', 'metro-tickets'],
    ['اشتراك المترو للطلبة', 'ar', 'metro-subscription'],
  ] as const)('are found for %s', (query, language, id) => expect(top(query, language)[0]).toBe(id));
});
