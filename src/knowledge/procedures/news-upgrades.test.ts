// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { findProcedure } from './catalog';
import type { Procedure } from './types';

/**
 * Where an official page on a trusted site now says what a news report used to be the only source for, the step
 * cites the official page, says only what it says, and no longer carries a news-report note.
 */
const NEWS_HOST = /(^|\.)(elwatannews\.com|elbalad\.news|youm7\.com)$/;
const hostOf = (url: string) => new URL(url).hostname;
const get = (id: string): Procedure => {
  const found = findProcedure(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};
const stepOf = (guide: Procedure, id: string) => {
  const found = guide.steps.find(item => item.id === id);
  if (!found) throw new Error(`no step ${id} in ${guide.id}`);
  return found;
};
const sourceOf = (guide: Procedure, id: string) => {
  const found = guide.sources.find(item => item.id === id);
  if (!found) throw new Error(`no source ${id} in ${guide.id}`);
  return found;
};

describe('attestation office hours come from the Foreign Ministry', () => {
  const guide = get('mfa-attestation');
  const step = stepOf(guide, 'late');
  const cited = sourceOf(guide, step.sourceId);

  it('cites the Ministry’s own announcement, read on 26 December 2026', () => {
    expect(hostOf(cited.url)).toBe('www.mfa.gov.eg');
    expect(cited.url).toContain('/MinistryNews/5659');
    expect(cited.checkedAt).toBe('2026-12-26');
    expect(cited.publishedDate).toBeNull();
  });

  it('names the date, the six offices and the hours, in both languages', () => {
    for (const word of ['14 June 2026', 'Ahmed Orabi', 'Merryland', '6th of October', 'Smouha', 'San Stefano', 'Minya', '9 a.m. to 7 p.m.', 'Saturday 10 a.m. to 1 p.m.']) expect(step.text.en).toContain(word);
    for (const word of ['14 يونيو 2026', 'أحمد عرابي', 'المريلاند', 'سموحة', 'سان استيفانو', 'المنيا']) expect(step.text.ar).toContain(word);
  });

  it('says the other offices keep the official hours, as the Ministry does, with no hours of its own for them', () => {
    expect(step.text.en).toContain('The other offices keep the official hours, Sunday to Thursday.');
    expect(step.text.ar).toContain('باقي المكاتب');
  });

  it('carries no news-report note and no news source', () => {
    expect(step.text.en).not.toMatch(/news report/);
    expect(step.text.ar).not.toMatch(/خبر صحفي/);
    expect(guide.sources.some(source => NEWS_HOST.test(hostOf(source.url)))).toBe(false);
  });

  it('says what is not settled: the Ministry’s offices page shows older hours for some of them', () => {
    expect(guide.notEstablished.some(item => item.en.includes('offices page'))).toBe(true);
  });
});

describe('form 6 in the old-age pension guide comes from the social insurance authority', () => {
  const guide = get('pension-old-age');
  const step = stepOf(guide, 'form-6');
  const cited = sourceOf(guide, step.sourceId);

  it('cites the authority’s form 6 page', () => {
    expect(hostOf(cited.url)).toBe('www.nosi.gov.eg');
    expect(cited.url).toContain('NotifyTermSecuredSubsEmp');
  });

  it('says the employer files it within a week, and nothing the page does not say', () => {
    expect(step.text.en).toContain('your employer files form 6');
    expect(step.text.en).toContain('within a week');
    expect(step.text.en).not.toContain('Keep your copy');
    expect(step.text.ar).toContain('استمارة 6');
    expect(step.text.ar).toContain('خلال أسبوع');
    expect(step.text.ar).not.toContain('احتفظ');
  });

  it('carries no news-report note and no news source', () => {
    expect(step.text.en).not.toMatch(/news report/);
    expect(guide.sources.some(source => NEWS_HOST.test(hostOf(source.url)))).toBe(false);
  });
});

describe('a second copy of the military service certificate comes from the military records department', () => {
  const guide = get('military-certificate');
  const step = stepOf(guide, 'lost');
  const cited = sourceOf(guide, step.sourceId);

  it('cites the department’s own site, read on 26 December 2026', () => {
    expect(hostOf(cited.url)).toBe('seglat.mod.gov.eg');
    expect(cited.checkedAt).toBe('2026-12-26');
    expect(cited.publishedDate).toBeNull();
  });

  it('says to register a request, follow it with your details, upload what is asked and choose where to collect', () => {
    for (const word of ['second copy', 'Military Records', 'register', 'upload', 'collect']) expect(step.text.en).toContain(word);
    for (const word of ['إصدار تالٍ', 'إدارة السجلات العسكرية', 'سجل طلب', 'ارفع', 'مكان الاستلام']) expect(step.text.ar).toContain(word);
  });

  it('keeps nothing the department’s site does not say: no police report, no stamp, no 2019 report', () => {
    expect(step.text.en).not.toMatch(/police|stamp|2019|report/i);
    expect(step.text.ar).not.toMatch(/محضر|ختم|2019|خبر/);
  });

  it('has no news source left, and says the papers and the fee are not established', () => {
    expect(guide.sources.some(source => NEWS_HOST.test(hostOf(source.url)))).toBe(false);
    expect(guide.notEstablished.some(item => /papers/.test(item.en))).toBe(true);
  });
});

describe('the gas instalments come from the Ministry of Petroleum', () => {
  const guide = get('gas-new-connection');
  const step = stepOf(guide, 'instalments');
  const cited = sourceOf(guide, step.sourceId);

  it('cites the Ministry’s own statement of 21 November 2024, read on 26 December 2026', () => {
    expect(hostOf(cited.url)).toBe('www.petroleum.gov.eg');
    expect(cited.url).toContain('mop_210112024_07');
    expect(cited.publishedDate).toBe('2024-11-21');
    expect(cited.checkedAt).toBe('2026-12-26');
  });

  it('says what the statement says: no down payment, no interest, with the monthly bill, over seven years, and when', () => {
    for (const word of ['21 November 2024', 'no down payment', 'no interest', 'monthly bill', 'seven years']) expect(step.text.en).toContain(word);
    for (const word of ['21 نوفمبر 2024', 'مقدم', 'فوايد', 'الفاتورة الشهرية', '7 سنين']) expect(step.text.ar).toContain(word);
    expect(step.text.en).not.toMatch(/news report|reported/);
  });

  it('leaves the contract steps on their news source, and the guide’s note says only the instalments are official', () => {
    expect(NEWS_HOST.test(hostOf(sourceOf(guide, stepOf(guide, 'papers').sourceId).url))).toBe(true);
    expect(guide.basis?.en).toMatch(/^Apart from the instalments, this guide follows an April 2025 news report/);
    expect(guide.basis?.ar).toContain('غير التقسيط');
  });
});
