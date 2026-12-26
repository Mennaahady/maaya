import { describe, expect, it } from 'vitest';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { parseWorksheet, validateEvidence, worksheetCsv, worksheetRows, type EvidenceRow } from './evidence';

const NOW = new Date('2026-12-17T09:00:00Z');
const rows = () => worksheetRows(id => findProcedure(id) ?? null, NOW);
const good: EvidenceRow = { officeId: 'heliopolis', serviceId: 'passport-new', field: 'hours', claim: 'Saturday to Thursday, 8 to 2', evidence: 'staff:call-2026-12-18-01', observedOn: '2026-12-18', checkedOn: '2026-12-18', reviewBy: '2027-01-15', reviewer: 'Nour H.', status: 'researched' };

describe('the office evidence worksheet', () => {
  it('has every office and pilot service, with unverified facts left blank', () => {
    const all = rows();
    expect(new Set(all.map(row => row.officeId)).size).toBe(12);
    const unknown = all.filter(row => row.status === 'awaiting');
    expect(unknown.length).toBeGreaterThan(0);
    expect(unknown.every(row => row.claim === '' && row.evidence === '' && row.reviewer === '' && row.checkedOn === '')).toBe(true);
    expect(validateEvidence(all)).toEqual([]);
  });

  it('survives a trip through a spreadsheet file', () => {
    expect(parseWorksheet(worksheetCsv(rows()))).toEqual(rows());
  });

  it('accepts a named, dated, referenced research fact', () => {
    expect(validateEvidence([good])).toEqual([]);
  });

  it.each([
    ['an office that does not exist', { officeId: 'nowhere' }],
    ['a service that does not exist', { serviceId: 'passport-teleport' }],
    ['no evidence', { evidence: '' }],
    ['evidence that is neither a secure link nor a staff reference', { evidence: 'someone told me' }],
    ['no reviewer', { reviewer: '' }],
    ['a date that is not one', { checkedOn: '18/12/2026' }],
    ['a review date before the check', { reviewBy: '2026-12-01' }],
    ['a test reviewer', { reviewer: 'Test Fixture' }],
    ['test evidence', { evidence: 'staff:fixture-1' }],
    ['a sample web address', { evidence: 'https://example.com/page' }],
  ])('refuses %s', (_name, change) => {
    expect(validateEvidence([{ ...good, ...change } as EvidenceRow])).not.toEqual([]);
  });

  it('refuses the same fact twice', () => {
    expect(validateEvidence([good, { ...good, claim: 'Another answer' }])).not.toEqual([]);
  });
});
