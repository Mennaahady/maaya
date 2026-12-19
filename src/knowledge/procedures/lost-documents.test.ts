import { describe, expect, it } from 'vitest';
import { isTrustedUrl } from '@/knowledge/sources/allowlist';
import { findProcedure } from './catalog';

const get = (id: string) => {
  const procedure = findProcedure(id);
  if (!procedure) throw new Error(`missing ${id}`);
  return procedure;
};
const english = (id: string) => get(id).steps.map(step => step.text.en).join(' ');
const gaps = (id: string) => get(id).notEstablished.map(item => item.en).join(' ');

// Read on 7 December 2026: the lost-passport section on moi.gov.eg and the lost-licence terms on traffic.moi.gov.eg.
describe('what the ministry says about a police report for a lost document', () => {
  it('says a passport lost in Egypt is reported at the passports section, and no police report is asked for', () => {
    expect(english('passport-replacement')).toMatch(/passports section/);
    expect(english('passport-replacement')).toMatch(/not asked for a police station report/);
    expect(gaps('passport-replacement')).not.toMatch(/reports/);
  });

  it('says what to bring for a passport lost abroad', () => {
    expect(english('passport-replacement')).toMatch(/Lost abroad.*arrival card.*lost passport/);
  });

  it('says that applying online for a lost licence takes the place of the police report', () => {
    for (const id of ['driving-licence-lost', 'vehicle-licence-lost']) expect(english(id), id).toMatch(/takes the place of the police station report/);
  });

  it('gives the lost vehicle licence the conditions the traffic portal states, and the police step for lost plates', () => {
    expect(english('vehicle-licence-lost')).toMatch(/fines clearance certificate/);
    expect(english('vehicle-licence-lost')).toMatch(/number plates.*police/);
    expect(english('vehicle-licence-lost')).not.toMatch(/No required documents are listed/);
    expect(gaps('vehicle-licence-lost')).not.toMatch(/none are published/);
  });

  it('cites a trusted page, dated that day, for each of these claims', () => {
    for (const id of ['passport-replacement', 'driving-licence-lost', 'vehicle-licence-lost']) {
      const procedure = get(id);
      const added = procedure.sources.filter(source => source.id.endsWith('2026-12-07'));
      expect(added.length, id).toBeGreaterThan(0);
      for (const source of added) expect(isTrustedUrl(source.url), source.url).toBe(true);
      for (const step of procedure.steps) expect(procedure.sources.map(source => source.id), `${id} ${step.id}`).toContain(step.sourceId);
    }
  });
});
