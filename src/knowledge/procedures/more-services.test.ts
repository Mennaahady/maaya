import { describe, expect, it } from 'vitest';
import { isTrustedUrl } from '@/knowledge/sources/allowlist';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { retrieve } from '@/knowledge/sources/retrieve';
import type { Audience } from '@/features/audience/audience';
import { catalog, findProcedure } from './catalog';
import { CATEGORIES } from './categories';
import { evaluate, validateCatalog } from './evaluate';
import { ministryProcedures } from './ministries';
import { places } from './hours';
import { RENEWALS } from './renewals';
import { PAPER_SOURCES } from './gaps-papers';

const HOURS_SOURCES = new Set(places.flatMap(place => place.sources.map(source => source.id)));

const FRESH = new Date('2026-12-05T10:00:00Z');
const PORTAL_ADDED = [
  'vehicle-sale-contract', 'vehicle-sale-poa', 'vehicle-data-verify', 'health-insurance-family', 'registered-contract-copy',
  'property-dispositions-certificate', 'pension-poa', 'pensions-view', 'school-fees-pay', 'exam-seat-number',
];
const MINISTRY = ['passport-new', 'passport-replacement', 'minor-travel-permit', 'vehicle-ownership-transfer', 'vehicle-first-licence', 'residence-apply', 'university-preferences'];

const get = (id: string) => {
  const procedure = findProcedure(id);
  if (!procedure) throw new Error(`missing ${id}`);
  return procedure;
};
const english = (id: string) => get(id).steps.map(step => step.text.en).join(' ');

describe('services added on 3 December', () => {
  it('are in the catalog, which still passes its checks', () => {
    for (const id of [...PORTAL_ADDED, ...MINISTRY]) expect(get(id).id).toBe(id);
    expect(validateCatalog(catalog)).toEqual([]);
    expect(new Set(catalog.map(procedure => procedure.id)).size).toBe(catalog.length);
    expect(ministryProcedures.map(procedure => procedure.id)).toEqual(MINISTRY);
  });

  it('cite trusted sites only, dated the day they were read', () => {
    for (const id of [...PORTAL_ADDED, ...MINISTRY]) {
      for (const source of get(id).sources) {
        expect(isTrustedUrl(source.url), source.url).toBe(true);
        // Opening hours (hours.ts) were read on 11 December, apart from the service itself.
        if (HOURS_SOURCES.has(source.id)) continue;
        // The missing papers (gaps-papers.ts) were read on 13 December.
        if (PAPER_SOURCES.has(source.id)) continue;
        // The ten portal pages were read again on 6 December 2026. The ministry pages were last read on 3 December.
        const portal = PORTAL_ADDED.includes(id);
        // The lost-passport section was read on 7 December, and the administration's own office page on 11 December.
        const round = RENEWALS.findLast(item => item.ids.includes(source.id));
        if (round) {
          expect([source.checkedAt, source.reviewBy]).toEqual([round.checkedAt, round.reviewBy]);
        } else if (source.id.startsWith('moi-passports-headquarters')) {
          expect([source.checkedAt, source.reviewBy]).toEqual(['2026-12-11', '2027-01-10']);
        } else {
          expect(source.checkedAt).toBe(portal ? '2026-12-06' : source.id.startsWith('moi-passport-loss') ? '2026-12-07' : '2026-12-03');
          expect(source.reviewBy).toBe(portal ? '2027-01-05' : '2027-01-02');
        }
        expect(source.publishedDate).toBeNull();
      }
    }
  });

  it('state a fee only where the page does: the passport pages', () => {
    expect(get('passport-new').fees.map(fee => fee.amountEgp)).toEqual([705, 500, 100]);
    expect(get('passport-replacement').fees.map(fee => fee.amountEgp)).toEqual([1155]);
    for (const id of [...PORTAL_ADDED, ...MINISTRY].filter(id => !id.startsWith('passport-'))) expect(get(id).fees, id).toEqual([]);
  });

  it('keep the limits the pages set', () => {
    expect(english('minor-travel-permit')).toMatch(/under 18/);
    expect(english('vehicle-sale-contract')).toMatch(/private vehicles/);
    expect(get('residence-apply').audiences).toEqual(['expat']);
    expect(get('property-dispositions-certificate').notEstablished.some(item => /copied/.test(item.en))).toBe(true);
  });

  it('apply once the person confirms the conditions, and are withheld after the review-by day', () => {
    for (const id of [...PORTAL_ADDED, ...MINISTRY]) {
      const procedure = get(id);
      const answers = Object.fromEntries(procedure.questions.map(question => [question.id, true]));
      expect(evaluate(procedure, answers, FRESH, procedure.audiences[0]).status, id).toBe('supported');
      expect(evaluate(procedure, answers, new Date('2027-04-01T00:00:00Z'), procedure.audiences[0]).status, id).toBe('stale');
    }
  });

  it('are listed under topics, including the three new ones', () => {
    for (const topic of ['travel', 'property', 'education']) {
      expect(CATEGORIES.map(category => category.id)).toContain(topic);
      expect(catalog.some(procedure => procedure.category === topic)).toBe(true);
    }
  });

  it('use no search keyword that another procedure already uses', () => {
    const added = new Set([...PORTAL_ADDED, ...MINISTRY]);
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

  it('are found by everyday questions in both languages', () => {
    const knowledge = buildKnowledge(catalog, FRESH);
    const ids = (question: string, language: 'en' | 'ar', audience: Audience = 'egyptian') => {
      const result = retrieve(knowledge, catalog, question, language, audience);
      return result.status === 'ok' ? result.passages.map(passage => passage.procedureId) : [];
    };
    expect(ids('How do I get a passport?', 'en')).toContain('passport-new');
    expect(ids('عايز أنقل ملكية العربية', 'ar')).toContain('vehicle-ownership-transfer');
    expect(ids('register my family for health insurance', 'en')).toContain('health-insurance-family');
    expect(ids('renew my residence permit', 'en', 'expat')).toContain('residence-apply');
  });
});
