// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { findProcedure } from './catalog';
import type { Procedure } from './types';

/**
 * The same corrections an outside legal adviser asked for in the residence guides, applied to the other
 * services for foreigners, 26 December 2026. A Cabinet fact is written only as the Cabinet's own page says it.
 */
const get = (id: string): Procedure => {
  const found = findProcedure(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};
const step = (procedure: Procedure, id: string) => {
  const found = procedure.steps.find(item => item.id === id);
  if (!found) throw new Error(`${procedure.id} has no step ${id}`);
  return found;
};
const sourceOf = (procedure: Procedure, id: string) => {
  const found = procedure.sources.find(item => item.id === step(procedure, id).sourceId);
  if (!found) throw new Error(`${procedure.id} step ${id} cites no listed source`);
  return found;
};

describe('tourist stay: what a visa allows is not how long it is valid', () => {
  const guide = get('tourist-stay-extension');

  it('says the five-year visa allows 180 days a stay, only for that visa, citing the Cabinet', () => {
    const text = step(guide, 'five-year-visa').text;
    expect(sourceOf(guide, 'five-year-visa').id).toMatch(/^cabinet-five-year-visa-/);
    expect(sourceOf(guide, 'five-year-visa').url).toContain('cabinet.gov.eg');
    expect(text.en).toMatch(/not the same|two different things/);
    expect(text.en).toContain('five-year visa');
    expect(text.en).toContain('180 days');
    expect(text.en).toContain('instead of 90');
    expect(text.en).toContain('only for that');
    expect(text.ar).toContain('خماسية');
    expect(text.ar).toContain('180');
    expect(text.ar).toContain('90');
    expect(text.ar).not.toBe(text.en);
  });
});

describe('overstay: regularising a stay', () => {
  const guide = get('visa-overstay');

  it('says it needs an Egyptian host and rules the Ministry sets, without a fee amount', () => {
    const text = step(guide, 'regularise-host').text;
    expect(sourceOf(guide, 'regularise-host').url).toContain('cabinet.gov.eg');
    expect(text.en).toContain('host');
    expect(text.en).toContain('Ministry of Interior');
    expect(text.ar).toContain('مستضيف');
    expect(`${text.en}${text.ar}`).not.toMatch(/\$|USD|1,000|1000|ألف/);
    expect(guide.notEstablished.map(item => item.en).join('\n')).toMatch(/administrative fee/);
  });

  it('says the Cabinet approved one more year on 9 September 2026, and no decision number', () => {
    const text = step(guide, 'regularise-extended').text;
    expect(sourceOf(guide, 'regularise-extended').url).toContain('cabinet.gov.eg');
    expect(text.en).toContain('9 September 2026');
    expect(text.en).toContain('one more year');
    expect(text.ar).toContain('9 سبتمبر 2026');
    expect(`${text.en}${text.ar}`).not.toMatch(/2807/);
  });
});

describe('work permit and residence are separate', () => {
  const guide = get('foreigner-work-permit');

  it('says a worker can be given residence, not that they get it', () => {
    const text = step(guide, 'residence').text;
    expect(text.en).toContain('can be given');
    expect(text.en).not.toMatch(/\bget temporary residence\b/);
    expect(text.ar).not.toBe(text.en);
  });

  it('says a work permit is separate from residence and that the passports administration approves it', () => {
    const text = step(guide, 'separate').text;
    expect(sourceOf(guide, 'separate').id).toMatch(/^moi-residence-sections-/);
    expect(text.en).toContain('separate from residence');
    expect(text.en).toContain('passports administration');
    expect(text.ar).toContain('منفصل');
  });

  it('gives the labour office hours as a news report, not as a fact', () => {
    const text = step(guide, 'hours-labour').text;
    expect(text.en).toContain('news report');
    expect(text.en).toContain('may keep other hours');
    expect(text.ar).toContain('تقرير');
  });
});

describe('a foreign investor', () => {
  it('is told what the investor residence needs is not known, not that a company gives it', () => {
    const guide = get('company-foreigner');
    expect(guide.notEstablished.map(item => item.en).join('\n')).toMatch(/investor.*residence|residence.*investor/i);
    expect(guide.notEstablished.map(item => item.ar).join('\n')).toContain('إقامة');
  });
});

describe('the new Cabinet sources', () => {
  it('are read today and due for review within a month', () => {
    for (const [id, stepId, source] of [['tourist-stay-extension', 'five-year-visa', 'cabinet-five-year-visa-'], ['visa-overstay', 'regularise-extended', 'cabinet-regularisation-']] as const) {
      const cited = sourceOf(get(id), stepId);
      expect(cited.id.startsWith(source), id).toBe(true);
      expect(cited.checkedAt).toBe('2026-12-26');
      expect(cited.reviewBy <= '2027-01-31').toBe(true);
    }
  });
});
