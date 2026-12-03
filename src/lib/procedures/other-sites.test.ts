import { describe, expect, it } from 'vitest';
import type { Audience } from '@/lib/audience/audience';
import { searchProcedures } from '@/lib/search/search';
import { isTrustedUrl } from '@/lib/sources/allowlist';
import { catalog } from './catalog';
import { evaluate, validateCatalog } from './evaluate';
import { otherSiteProcedures } from './other-sites';

const FRESH = new Date('2026-12-05T10:00:00Z');
const HOSTS: Record<string, string> = {
  'military-travel-permit': 'tagned.mod.gov.eg',
  'military-study-deferment': 'tagned.mod.gov.eg',
  'landline-new': 'te.eg',
  'water-contract-end': 'www.hcww.com.eg',
  'degree-equivalence': 'equ.scu.eg',
  'refugee-registration': 'help.unhcr.org',
};

const get = (id: string) => {
  const procedure = otherSiteProcedures.find(item => item.id === id);
  if (!procedure) throw new Error(`missing ${id}`);
  return procedure;
};
const top = (query: string, language: 'en' | 'ar' = 'en') => searchProcedures(catalog, query, language).map(hit => hit.procedure.id);

describe('services from the sites approved on 3 December', () => {
  it('are in the catalog, which still passes its checks', () => {
    expect(otherSiteProcedures.map(procedure => procedure.id)).toEqual(Object.keys(HOSTS));
    for (const procedure of otherSiteProcedures) expect(catalog).toContain(procedure);
    expect(validateCatalog(catalog)).toEqual([]);
  });

  it('cite only the approved site for each, dated the day it was read', () => {
    for (const [id, host] of Object.entries(HOSTS)) {
      for (const source of get(id).sources) {
        expect(new URL(source.url).hostname).toBe(host);
        expect(isTrustedUrl(source.url), source.url).toBe(true);
        expect(source.checkedAt).toBe('2026-12-03');
        expect(source.reviewBy).toBe('2027-01-02');
      }
    }
  });

  it('trust the approved hosts and not their wider domains', () => {
    for (const url of ['https://mod.gov.eg/page', 'https://scu.eg/page', 'https://unhcr.org/page', 'https://nothcww.com.eg/page', 'https://te.eg.evil.example/page']) {
      expect(isTrustedUrl(url), url).toBe(false);
    }
  });

  it('state a fee only where the page does', () => {
    expect(get('landline-new').fees.map(fee => fee.amountEgp)).toEqual([44, 150, 8, 250]);
    expect(get('degree-equivalence').fees.map(fee => fee.amountEgp)).toEqual([1500, 2500, 2500, 3000, 945]);
    for (const id of ['military-travel-permit', 'military-study-deferment', 'water-contract-end', 'refugee-registration']) expect(get(id).fees, id).toEqual([]);
  });

  it('apply to their audience and are withheld after the review-by day', () => {
    expect(get('refugee-registration').audiences).toEqual(['expat']);
    for (const procedure of otherSiteProcedures) {
      const audience: Audience = procedure.audiences[0];
      expect(evaluate(procedure, {}, FRESH, audience).status, procedure.id).toBe('supported');
      expect(evaluate(procedure, {}, new Date('2027-01-03T00:00:00Z'), audience).status, procedure.id).toBe('stale');
    }
  });

  it('are found by everyday questions', () => {
    expect(top('I need a new landline')[0]).toBe('landline-new');
    expect(top('end my water contract')[0]).toBe('water-contract-end');
    expect(top('عايز أرفع عداد المياه', 'ar')[0]).toBe('water-contract-end');
    expect(top('postpone my military service')[0]).toBe('military-study-deferment');
    expect(top('تأجيل التجنيد', 'ar')[0]).toBe('military-study-deferment');
    expect(top('foreign degree equivalence')[0]).toBe('degree-equivalence');
    expect(top('refugee registration')[0]).toBe('refugee-registration');
  });

  it('do not answer neighbouring questions we have no page for', () => {
    expect(top('get internet at home')).toEqual([]);
    expect(top('how do I pay my water bill')).toEqual([]);
    expect(top('عايز أركب عداد مياه', 'ar')).toEqual([]);
    expect(top('Get electricity and water in my name')).toEqual([]);
  });

  it('use no search keyword that another procedure already uses', () => {
    const added = new Set(Object.keys(HOSTS));
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const procedure of catalog) {
      for (const language of ['en', 'ar'] as const) {
        for (const keyword of procedure.keywords[language]) {
          const key = `${language}:${keyword.toLowerCase()}`;
          const other = seen.get(key);
          if (other && other !== procedure.id && (added.has(procedure.id) || added.has(other))) clashes.push(`${key} (${other}, ${procedure.id})`);
          seen.set(key, procedure.id);
        }
      }
    }
    expect(clashes).toEqual([]);
  });
});
