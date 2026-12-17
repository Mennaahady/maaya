import { describe, expect, it } from 'vitest';
import { catalog, customsBaggageCheck, customsRestrictedItems, customsReturningResident, customsVisitorAllowance, egyptEVisa as visa, findProcedure, helpNumbers, rationCardActivation, rationCardReplacement, remoteGeneralPoaCases as poa, residencePermitAppointment } from './catalog';
import { evaluate, matchProcedures, validateCatalog } from './evaluate';
import type { Procedure } from './types';

const FRESH = new Date('2026-11-25T10:00:00Z');
const citizen = { citizen: true };

describe('evaluate', () => {
  it('returns the documented steps for a citizen while the source is fresh', () => {
    const result = evaluate(poa, citizen, FRESH);
    expect(result.status).toBe('supported');
    if (result.status === 'supported') {
      expect(result.steps).toHaveLength(4);
      expect(result.sources[0].url).toContain('mcit.gov.eg');
      expect(result.sources[0].checkedAt).toBe('2026-12-03');
    }
  });

  it('abstains when the user does not confirm a required question', () => {
    const result = evaluate(poa, { citizen: false }, FRESH);
    expect(result.status).toBe('out-of-scope');
    if (result.status === 'out-of-scope') expect(result.unmet.map(q => q.id)).toEqual(['citizen']);
    expect(evaluate(poa, {}, FRESH).status).toBe('out-of-scope');
  });

  it('withholds the steps once the source is past its review-by day, and not before', () => {
    expect(evaluate(poa, citizen, new Date('2027-01-02T23:59:00Z')).status).toBe('supported');
    const stale = evaluate(poa, citizen, new Date('2027-01-03T00:00:00Z'));
    expect(stale.status).toBe('stale');
    expect(stale).not.toHaveProperty('steps');
    if (stale.status === 'stale') expect(stale.staleSources.map(s => s.id)).toEqual(['mcit-remote-poa-2026-11-07']);
  });

  it('says not-covered for anything outside the catalog', () => {
    expect(evaluate(null, citizen, FRESH)).toEqual({ status: 'not-covered' });
  });

  it('does not let an unused stale source block steps that do not depend on it', () => {
    const withExtra: Procedure = {
      ...poa,
      sources: [...poa.sources, { ...poa.sources[0], id: 'old-unused', reviewBy: '2026-01-01' }],
    };
    expect(evaluate(withExtra, citizen, FRESH).status).toBe('supported');
  });
});

describe('evaluate by audience', () => {
  it('shows steps to an audience the sources cover, and when none is chosen', () => {
    expect(evaluate(poa, citizen, FRESH, 'egyptian').status).toBe('supported');
    expect(evaluate(poa, citizen, FRESH, null).status).toBe('supported');
  });

  it('tells tourists and expats the sources do not cover them, with no steps, even if they tick the citizen box', () => {
    for (const audience of ['tourist', 'expat'] as const) {
      const result = evaluate(poa, citizen, FRESH, audience);
      expect(result.status).toBe('other-audience');
      expect(result).not.toHaveProperty('steps');
      if (result.status === 'other-audience') expect(result.audience).toBe(audience);
    }
  });

  it('still returns not-covered for an unknown procedure', () => {
    expect(evaluate(null, {}, FRESH, 'tourist').status).toBe('not-covered');
  });
});

describe('matchProcedures', () => {
  it('matches English and Arabic keywords', () => {
    const powers = [poa.id, 'vehicle-sale-poa', 'pension-poa', 'general-poa-banks'];
    expect(matchProcedures(catalog, 'I need a Power of Attorney', 'en').map(p => p.id)).toEqual(powers);
    expect(matchProcedures(catalog, 'عايز أعمل توكيل', 'ar').map(p => p.id)).toEqual(powers);
  });

  it('matches nothing for topics we have no source for', () => {
    expect(matchProcedures(catalog, 'How do I get a mortgage?', 'en')).toEqual([]);
    expect(matchProcedures(catalog, '   ', 'en')).toEqual([]);
  });
});

describe('findProcedure', () => {
  it('finds by id and returns null for unknown ids', () => {
    expect(findProcedure(poa.id)).toBe(catalog.find(procedure => procedure.id === poa.id));
    expect(findProcedure('nope')).toBeNull();
  });
});

describe('validateCatalog', () => {
  it('passes for the shipped catalog: every claim has a source, dates and an owner', () => {
    expect(validateCatalog(catalog)).toEqual([]);
  });

  it('reports a step with an unknown source', () => {
    const broken: Procedure = { ...poa, steps: [{ ...poa.steps[0], sourceId: 'missing' }] };
    expect(validateCatalog([broken]).join('\n')).toMatch(/unknown source missing/);
  });

  it('reports bad dates, a missing owner and a review-by before the check date', () => {
    const source = { ...poa.sources[0], checkedAt: '22 November 2026', owner: ' ', reviewBy: '2026-01-01' };
    const broken: Procedure = { ...poa, sources: [source] };
    const text = validateCatalog([broken]).join('\n');
    expect(text).toMatch(/checkedAt is not an ISO date/);
    expect(text).toMatch(/needs an owner/);
  });

  it('reports reviewBy before checkedAt when both are valid dates', () => {
    const broken: Procedure = { ...poa, sources: [{ ...poa.sources[0], checkedAt: '2026-11-22', reviewBy: '2026-11-01' }] };
    expect(validateCatalog([broken]).join('\n')).toMatch(/reviewBy is before checkedAt/);
  });

  it('reports duplicate ids, empty procedures and missing Arabic', () => {
    const empty: Procedure = { ...poa, id: 'x', steps: [], sources: [], title: { en: 'X', ar: '' } };
    const text = validateCatalog([poa, { ...poa }, empty]).join('\n');
    expect(text).toMatch(/duplicate id/);
    expect(text).toMatch(/has no steps/);
    expect(text).toMatch(/has no sources/);
    expect(text).toMatch(/title needs English and Arabic/);
  });
  it('reports a fee with an unknown source, a bad amount or a missing label', () => {
    const fee = { id: 'f1', label: { en: 'Fee', ar: 'رسوم' }, amountEgp: 100, sourceId: poa.sources[0].id };
    expect(validateCatalog([{ ...poa, fees: [fee] }])).toEqual([]);
    const text = validateCatalog([
      { ...poa, fees: [{ ...fee, sourceId: 'missing' }, { ...fee, id: 'f2', amountEgp: 0 }, { ...fee, id: 'f3', label: { en: 'Fee', ar: '' } }, { ...fee }, { ...fee }] },
    ]).join('\n');
    expect(text).toMatch(/fee f1: unknown source missing/);
    expect(text).toMatch(/fee f2: amount must be above 0/);
    expect(text).toMatch(/fee f3: needs English and Arabic label/);
    expect(text).toMatch(/fee f1: duplicate id/);
  });

  it('lists no fee for the power-of-attorney procedure because its source does not state one', () => {
    expect(poa.fees).toEqual([]);
    expect(poa.notEstablished.map(item => item.en)).toContain('The fee amount');
  });
});

describe('validateCatalog audiences', () => {
  it('flags a procedure that names no audience', () => {
    const broken: Procedure = { ...poa, audiences: [] };
    expect(validateCatalog([broken]).some(problem => /audience/.test(problem))).toBe(true);
  });
});

describe('Egypt e-Visa procedure', () => {
  const visitor = { visitor: true };

  it('shows its four sourced steps to a visitor while the source is fresh, with no fee and no publication date invented', () => {
    const result = evaluate(visa, visitor, FRESH, 'tourist');
    expect(result.status).toBe('supported');
    if (result.status === 'supported') {
      expect(result.steps).toHaveLength(4);
      expect(result.sources[0].url).toBe('https://visa2egypt.gov.eg/');
    }
    expect(visa.fees).toEqual([]);
    expect(visa.sources[0].publishedDate).toBeNull();
  });

  it('is not shown to Egyptians or foreign residents, and abstains until the visitor box is ticked', () => {
    expect(evaluate(visa, visitor, FRESH, 'egyptian').status).toBe('other-audience');
    expect(evaluate(visa, visitor, FRESH, 'expat').status).toBe('other-audience');
    expect(evaluate(visa, {}, FRESH, 'tourist').status).toBe('out-of-scope');
  });

  it('goes stale after its review-by day', () => {
    expect(evaluate(visa, visitor, new Date('2027-01-05T10:00:00Z'), 'tourist').status).toBe('stale');
  });

  it('is matched by the word visa in English and Arabic', () => {
    expect(matchProcedures(catalog, 'I need a visa', 'en').map(p => p.id)).toEqual(['egypt-e-visa']);
    expect(matchProcedures(catalog, 'عايز تأشيرة', 'ar').map(p => p.id)).toEqual(['egypt-e-visa']);
  });

  it('keeps the catalog valid, and a bad publishedDate is flagged', () => {
    expect(validateCatalog(catalog)).toEqual([]);
    const bad: Procedure = { ...visa, sources: [{ ...visa.sources[0], publishedDate: 'last week' }] };
    expect(validateCatalog([bad]).some(problem => /publishedDate/.test(problem))).toBe(true);
  });
});

describe('Digital Egypt procedures', () => {
  it('lets an Egyptian ration card holder see the replacement and activation steps, and nobody else', () => {
    for (const procedure of [rationCardReplacement, rationCardActivation]) {
      const result = evaluate(procedure, { holder: true }, FRESH, 'egyptian');
      expect(result.status).toBe('supported');
      if (result.status === 'supported') expect(result.steps).toHaveLength(4);
      expect(evaluate(procedure, { holder: true }, FRESH, 'tourist').status).toBe('other-audience');
      expect(evaluate(procedure, { holder: true }, FRESH, 'expat').status).toBe('other-audience');
      expect(evaluate(procedure, {}, FRESH, 'egyptian').status).toBe('out-of-scope');
      expect(procedure.fees).toEqual([]);
    }
  });

  it('shows the listed help numbers to every audience with no question to answer', () => {
    for (const audience of ['egyptian', 'tourist', 'expat'] as const) {
      const result = evaluate(helpNumbers, {}, FRESH, audience);
      expect(result.status).toBe('supported');
      if (result.status === 'supported') expect(result.steps.map(step => step.text.en).join(' ')).toMatch(/122.*123.*121.*15999/);
    }
  });

  it('does not claim numbers the page does not list', () => {
    const text = helpNumbers.steps.map(step => step.text.en).join(' ');
    expect(text).not.toMatch(/(180|126|191|112|911)/);
    expect(helpNumbers.notEstablished.map(item => item.en).join(' ')).toMatch(/fire brigade[\s\S]*tourist police/);
  });

  it('keeps every source dated, owned and valid', () => {
    expect(validateCatalog(catalog)).toEqual([]);
    expect(catalog.slice(0, 10).map(procedure => procedure.id)).toEqual(['remote-general-poa-cases', 'egypt-e-visa', 'ration-card-replacement', 'ration-card-activation', 'help-numbers', 'customs-visitor-allowance', 'customs-returning-resident', 'customs-restricted-items', 'customs-baggage-check', 'residence-permit-appointment']);
  });
});

describe('Customs Authority procedures', () => {
  const text = (procedure: typeof customsVisitorAllowance, language: 'en' | 'ar' = 'en') => procedure.steps.map(step => step.text[language]).join(' ');

  it('gives each audience something sourced, so foreign residents are no longer left with nothing', () => {
    for (const audience of ['egyptian', 'tourist', 'expat'] as const) {
      const covered = catalog.filter(procedure => procedure.audiences.includes(audience));
      expect(covered.length).toBeGreaterThan(1);
    }
    expect(catalog.filter(procedure => procedure.audiences.includes('expat')).map(p => p.id)).toEqual(expect.arrayContaining(['customs-returning-resident', 'customs-restricted-items', 'customs-baggage-check']));
  });

  it('shows the visitor allowance to visitors only, and the resident one to residents only', () => {
    expect(evaluate(customsVisitorAllowance, { visitor: true }, FRESH, 'tourist').status).toBe('supported');
    expect(evaluate(customsVisitorAllowance, { visitor: true }, FRESH, 'expat').status).toBe('other-audience');
    expect(evaluate(customsVisitorAllowance, { visitor: true }, FRESH, 'egyptian').status).toBe('other-audience');
    for (const audience of ['egyptian', 'expat'] as const) expect(evaluate(customsReturningResident, { resident: true }, FRESH, audience).status).toBe('supported');
    expect(evaluate(customsReturningResident, { resident: true }, FRESH, 'tourist').status).toBe('other-audience');
    expect(evaluate(customsVisitorAllowance, {}, FRESH, 'tourist').status).toBe('out-of-scope');
  });

  it('shows the restricted-items and baggage steps to everyone with no question to answer', () => {
    for (const procedure of [customsRestrictedItems, customsBaggageCheck]) {
      for (const audience of ['egyptian', 'tourist', 'expat'] as const) {
        const result = evaluate(procedure, {}, FRESH, audience);
        expect(result.status).toBe('supported');
        if (result.status === 'supported') expect(result.steps.length).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it('states exactly the amounts and limits the page states, and no others', () => {
    const visitor = text(customsVisitorAllowance);
    expect(visitor).toContain('EGP 15,000');
    expect(visitor).toContain('USD 200');
    expect(visitor).toMatch(/200\)|200 grams/);
    expect(visitor).toMatch(/4 times in a year/);
    const resident = text(customsReturningResident);
    expect(resident).toContain('EGP 15,000');
    expect(resident).toContain('USD 300');
    expect(resident).toMatch(/twice in a year/);
    expect(visitor).not.toContain('USD 300');
    expect(resident).not.toContain('USD 200');
    expect(text(customsRestrictedItems)).toContain('up to five');
    expect(text(customsRestrictedItems)).toContain('EGP 15,000');
    expect(text(customsVisitorAllowance, 'ar')).toContain('١٥ ألف جنيه');
    expect(text(customsReturningResident, 'ar')).toContain('٣٠٠ دولار');
  });

  it('is honest about what the page does not say, including who counts as a resident', () => {
    expect(customsReturningResident.notEstablished.map(item => item.en).join(' ')).toMatch(/Who counts as a resident/);
    expect(customsRestrictedItems.notEstablished.map(item => item.en).join(' ')).toMatch(/full list of restricted goods/);
    for (const procedure of [customsVisitorAllowance, customsReturningResident, customsRestrictedItems, customsBaggageCheck]) {
      expect(procedure.fees).toEqual([]);
      expect(procedure.sources[0].url).toMatch(/^https:\/\/www\.customs\.gov\.eg\//);
      expect(procedure.sources[0].publishedDate).toBeNull();
      expect(procedure.sources[0].checkedAt).toBe('2026-12-01');
    }
  });

  it('is found by customs words in English and Arabic', () => {
    expect(matchProcedures(catalog, 'what are the customs rules for duty free', 'en').map(p => p.id)).toEqual(expect.arrayContaining(['customs-visitor-allowance', 'customs-returning-resident']));
    expect(matchProcedures(catalog, 'عايز أعرف الجمارك', 'ar').length).toBeGreaterThanOrEqual(4);
  });
});

describe('Residence permit appointment', () => {
  const foreign = { 'foreign-resident': true };

  it('shows the booking steps to a foreign resident, and to no one else', () => {
    const result = evaluate(residencePermitAppointment, foreign, FRESH, 'expat');
    expect(result.status).toBe('supported');
    if (result.status === 'supported') {
      expect(result.steps).toHaveLength(7);
      expect(result.steps.map(step => step.text.en).join(' ')).toMatch(/QR code/);
    }
    for (const audience of ['egyptian', 'tourist'] as const) expect(evaluate(residencePermitAppointment, foreign, FRESH, audience).status).toBe('other-audience');
    expect(evaluate(residencePermitAppointment, {}, FRESH, 'expat').status).toBe('out-of-scope');
  });

  it('claims no fee, documents or eligibility, because the booking pages state none', () => {
    expect(residencePermitAppointment.fees).toEqual([]);
    expect(residencePermitAppointment.notEstablished.map(item => item.en).join(' ')).toMatch(/fee[\s\S]*documents to bring[\s\S]*Who needs a permit/);
    expect(residencePermitAppointment.sources[0].url).toBe('https://eres.moi.gov.eg/explore');
    expect(residencePermitAppointment.sources[0].publishedDate).toBeNull();
  });

  it('is found by residency words in English and Arabic', () => {
    expect(matchProcedures(catalog, 'sort out my residency papers', 'en').map(p => p.id)).toContain('residence-permit-appointment');
    expect(matchProcedures(catalog, 'عايز أحجز ميعاد إقامة', 'ar').map(p => p.id)).toContain('residence-permit-appointment');
    // The booking pages do not say how to renew; the passports administration's own page does.
    expect(matchProcedures(catalog, 'عايز أجدد الإقامة', 'ar').map(p => p.id)).toContain('residence-apply');
  });
});
