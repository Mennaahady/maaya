// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { catalog, findProcedure } from './catalog';
import { planSteps } from '../rules/rules';
import type { Procedure } from './types';

/**
 * A guide that rests on news reports alone says so, in the person's words, with the dates of the reports. A news
 * report is a pointer to a rule, not the rule: an outside legal adviser asked for exactly this on 25 December 2026.
 * The note is a field of its own, not a step, so it is never numbered and never lands in a saved checklist.
 */
const NEWS_HOST = /(^|\.)(elwatannews\.com|elbalad\.news|youm7\.com)$/;
const onlyNews = (procedure: Procedure) => procedure.sources.length > 0 && procedure.sources.every(source => {
  try { return NEWS_HOST.test(new URL(source.url).hostname); } catch { return false; }
});

const TEN = ['medical-form-111', 'state-treatment', 'marriage-egyptians', 'gas-new-connection', 'gas-name-change', 'divorce-steps', 'inheritance-declaration', 'electricity-name-change', 'custody-maintenance', 'consumer-complaint'];

const get = (id: string): Procedure => {
  const found = findProcedure(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};

describe('a guide built on news reports says so', () => {
  for (const id of TEN) {
    it(`${id} says what it rests on, in both languages, outside its steps`, () => {
      const guide = get(id);
      if (!guide.basis) throw new Error(`${id} has no basis note`);
      expect(guide.basis.en).toContain('news report');
      expect(guide.basis.en).toContain('no official text');
      expect(guide.basis.en).toMatch(/\b(19|20)\d\d\b/);
      expect(guide.basis.ar).toMatch(/تقرير|تقارير/);
      expect(guide.basis.ar).toContain('نص رسمي');
      expect(guide.basis.ar).toMatch(/\d{4}/);
      expect(guide.basis.ar).not.toBe(guide.basis.en);
      expect(guide.steps.some(step => step.id === 'basis')).toBe(false);
    });
  }

  it('is required of every guide in the catalog that rests on news alone', () => {
    const missing = catalog.filter(onlyNews).filter(guide => !guide.basis).map(guide => guide.id);
    expect(missing).toEqual([]);
  });

  it('is not added to a guide that has other official sources', () => {
    const wrong = catalog.filter(guide => !TEN.includes(guide.id) && guide.basis).map(guide => guide.id);
    expect(wrong).toEqual([]);
  });

  it('never reaches a saved checklist', () => {
    const guide = get('gas-new-connection');
    const plan = planSteps(guide, {}, findProcedure, new Date('2026-12-20T10:00:00Z'));
    expect(plan.steps.length).toBe(guide.steps.length);
    expect(JSON.stringify(plan.steps)).not.toContain('news report');
  });
});

describe('the consumer complaint guide uses the official hotline page for the hotline', () => {
  const guide = get('consumer-complaint');

  it('says the hotline takes complaints around the clock, citing the Cabinet', () => {
    const step = guide.steps.find(item => item.id === 'hotline');
    if (!step) throw new Error('no hotline step');
    const cited = guide.sources.find(source => source.id === step.sourceId);
    expect(cited?.url).toContain('cabinet.gov.eg');
    expect(step.text.en).toContain('19588');
    expect(step.text.en).toContain('around the clock');
    expect(step.text.ar).toContain('19588');
    expect(step.text.ar).toContain('على مدار الساعة');
  });

  it('says the rest follows news reports', () => {
    expect(guide.basis?.en).toContain('Apart from the hotline');
    expect(guide.basis?.ar).toContain('الخط الساخن');
  });
});
