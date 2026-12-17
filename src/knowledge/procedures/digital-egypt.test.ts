import { describe, expect, it } from 'vitest';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { isTrustedUrl } from '@/knowledge/sources/allowlist';
import { retrieve } from '@/knowledge/sources/retrieve';
import { catalog } from './catalog';
import { digitalEgyptProcedures, criminalRecord, vehicleLicenceRenew, nationalIdLost, vehicleFinesPay } from './digital-egypt';
import { evaluate, validateCatalog } from './evaluate';

const FRESH = new Date('2026-12-05T10:00:00Z');
const text = (procedure: (typeof catalog)[number], language: 'en' | 'ar') => procedure.steps.map(step => step.text[language]).join(' ');

describe('procedures read from the Digital Egypt portal', () => {
  it('are all in the catalog and pass the catalog checks', () => {
    // The catalog adds opening hours to some services (hours.ts), so they are matched by id.
    for (const procedure of digitalEgyptProcedures) expect(catalog.map(p => p.id)).toContain(procedure.id);
    expect(validateCatalog(catalog)).toEqual([]);
    expect(new Set(catalog.map(procedure => procedure.id)).size).toBe(catalog.length);
    expect(digitalEgyptProcedures.length).toBeGreaterThanOrEqual(25);
  });

  it('each name the portal page for that service, on a trusted host, dated and owned', () => {
    for (const procedure of digitalEgyptProcedures) {
      // Two lost licences also quote the traffic portal (lost-documents.test.ts).
      const [source, ...more] = procedure.sources;
      if (!['driving-licence-lost', 'vehicle-licence-lost'].includes(procedure.id)) expect(more, procedure.id).toEqual([]);
      expect(isTrustedUrl(source.url)).toBe(true);
      expect(source.url).toMatch(/^https:\/\/digital\.gov\.eg\/categories\/terms\/%/);
      // All 36 pages were read again on 6 December 2026 (docs/SOURCE_READING.md).
      expect(source.checkedAt).toBe('2026-12-06');
      expect(source.reviewBy).toBe('2027-01-05');
      expect(source.publishedDate).toBeNull();
      expect(procedure.steps.every(step => [source, ...more].some(cited => cited.id === step.sourceId))).toBe(true);
    }
  });

  it('never state a fee or a money amount, because the pages state none', () => {
    for (const procedure of digitalEgyptProcedures) {
      expect(procedure.fees).toEqual([]);
      expect(procedure.notEstablished.map(item => item.en)).toContain('The fee amount');
      const all = `${text(procedure, 'en')} ${text(procedure, 'ar')}`;
      expect(all).not.toMatch(/\d+\s*(EGP|LE|جنيه|ج\.م)/i);
    }
  });

  it('say how long the criminal record takes only because that page states it, and leave the others silent', () => {
    expect(text(criminalRecord, 'en')).toContain('72 hours');
    expect(criminalRecord.notEstablished.map(item => item.en)).not.toContain('How long it takes');
    expect(nationalIdLost.notEstablished.map(item => item.en)).toContain('How long it takes');
    expect(text(nationalIdLost, 'en')).not.toMatch(/\d+ (hours|days)/);
  });

  it('are shown to Egyptians only, who must confirm the conditions the pages set', () => {
    for (const procedure of digitalEgyptProcedures) {
      expect(procedure.audiences).toEqual(['egyptian']);
      expect(evaluate(procedure, {}, FRESH, 'tourist').status).toBe('other-audience');
      const answers = Object.fromEntries(procedure.questions.map(question => [question.id, true]));
      expect(evaluate(procedure, answers, FRESH, 'egyptian').status).toBe('supported');
      if (procedure.questions.length > 0) expect(evaluate(procedure, {}, FRESH, 'egyptian').status).toBe('out-of-scope');
    }
  });

  it('give the vehicle fines page the terms it now shows: a terms box to accept, and delivery within three working days', () => {
    // On 1 December this page was recorded as having no terms. On 6 December it showed three delivery terms and an accept box.
    expect(text(vehicleFinesPay, 'en')).toContain('Accept the terms and conditions');
    expect(text(vehicleFinesPay, 'en')).toContain('within three working days');
    expect(vehicleFinesPay.notEstablished.map(item => item.en).join(' ')).not.toMatch(/none are published/);
  });

  it('keep the vehicle licence limits the page sets', () => {
    expect(text(vehicleLicenceRenew, 'en')).toMatch(/private car or a motorcycle, under 2030 CC/);
    expect(vehicleLicenceRenew.questions.map(question => question.id)).toEqual(['type', 'cc']);
  });

  it('are withheld once their sources pass the review-by day', () => {
    expect(evaluate(criminalRecord, { 'in-egypt': true, fingerprints: true }, new Date('2027-01-06T00:00:00Z'), 'egyptian').status).toBe('stale');
  });

  it('use no search keyword that another procedure already uses (the older customs and ration pages share some on purpose)', () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const procedure of catalog) {
      for (const language of ['en', 'ar'] as const) {
        for (const keyword of procedure.keywords[language]) {
          const key = `${language}:${keyword.toLowerCase()}`;
          const other = seen.get(key);
          const isNew = digitalEgyptProcedures.some(p => p.id === procedure.id) || digitalEgyptProcedures.some(p => p.id === other);
          if (other && other !== procedure.id && isNew) clashes.push(`${key} (${other}, ${procedure.id})`);
          seen.set(key, procedure.id);
        }
      }
    }
    expect(clashes).toEqual([]);
  });
});

describe('the agent over the larger catalog', () => {
  const knowledge = buildKnowledge(catalog, FRESH);

  it('finds the right procedure for everyday questions, in English and Arabic', () => {
    const ids = (question: string, language: 'en' | 'ar') => {
      const result = retrieve(knowledge, catalog, question, language, 'egyptian');
      return result.status === 'ok' ? new Set(result.passages.map(passage => passage.procedureId)) : new Set<string>();
    };
    expect(ids('I lost my national ID', 'en').has('national-id-lost')).toBe(true);
    expect(ids('ازاي أطلع فيش وتشبيه', 'ar').has('criminal-record-certificate')).toBe(true);
    expect(ids('How do I renew my car licence?', 'en').has('vehicle-licence-renew')).toBe(true);
    expect(ids('عايز أحجز ميعاد توثيق', 'ar').has('notary-appointment')).toBe(true);
  });

  it('still returns nothing for a question the sources do not touch', () => {
    for (const question of ['Where can I find a good plumber?', 'What is the best restaurant in Cairo?', 'Is it going to rain tomorrow?']) {
      expect(retrieve(knowledge, catalog, question, 'en', 'egyptian').status).toBe('none');
    }
  });
});
