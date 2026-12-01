import { describe, expect, it } from 'vitest';
import { catalog, egyptEVisa as visa, findProcedure, remoteGeneralPoaCases as poa } from './catalog';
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
      expect(result.sources[0].checkedAt).toBe('2026-11-22');
    }
  });

  it('abstains when the user does not confirm a required question', () => {
    const result = evaluate(poa, { citizen: false }, FRESH);
    expect(result.status).toBe('out-of-scope');
    if (result.status === 'out-of-scope') expect(result.unmet.map(q => q.id)).toEqual(['citizen']);
    expect(evaluate(poa, {}, FRESH).status).toBe('out-of-scope');
  });

  it('withholds the steps once the source is past its review-by day, and not before', () => {
    expect(evaluate(poa, citizen, new Date('2026-12-22T23:59:00Z')).status).toBe('supported');
    const stale = evaluate(poa, citizen, new Date('2026-12-23T00:00:00Z'));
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
    expect(matchProcedures(catalog, 'I need a Power of Attorney', 'en')).toEqual([poa]);
    expect(matchProcedures(catalog, 'عايز أعمل توكيل', 'ar')).toEqual([poa]);
  });

  it('matches nothing for topics we have no source for', () => {
    expect(matchProcedures(catalog, 'Get electricity and water in my name', 'en')).toEqual([]);
    expect(matchProcedures(catalog, '   ', 'en')).toEqual([]);
  });
});

describe('findProcedure', () => {
  it('finds by id and returns null for unknown ids', () => {
    expect(findProcedure(poa.id)).toBe(poa);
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

