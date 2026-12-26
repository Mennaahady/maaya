// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { catalog, findProcedure } from './catalog';
import { withNewsFraming } from './news-basis';
import type { Procedure, Source } from './types';

/**
 * A step that rests on a news report says so itself, in both languages, with the month of the report. A news
 * report points to a rule; it is not the rule. The words come from the source's own date, so they cannot drift
 * from it. A step that already names itself as a report is left as it is.
 */
const NEWS_HOST = /(^|\.)(elwatannews\.com|elbalad\.news|youm7\.com)$/;
const isNews = (source: Source) => { try { return NEWS_HOST.test(new URL(source.url).hostname); } catch { return false; } };
const EN_REPORT = /report/i;
const AR_REPORT = /خبر|تقرير|تقارير|المنشور|صحف/;

const get = (id: string): Procedure => {
  const found = findProcedure(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};
const step = (guide: Procedure, id: string) => {
  const found = guide.steps.find(item => item.id === id);
  if (!found) throw new Error(`no step ${id} in ${guide.id}`);
  return found;
};

describe('every step that rests on a news report names itself as one', () => {
  it('in both languages, in every guide that has no note of its own', () => {
    const unframed: string[] = [];
    for (const guide of catalog) {
      if (guide.basis) continue;
      const news = new Set(guide.sources.filter(isNews).map(source => source.id));
      for (const item of guide.steps) {
        if (!news.has(item.sourceId)) continue;
        if (!EN_REPORT.test(item.text.en) || !AR_REPORT.test(item.text.ar)) unframed.push(`${guide.id}/${item.id}`);
      }
    }
    expect(unframed).toEqual([]);
  });

  it('leaves steps that rest on an official page as they were', () => {
    const guide = get('bank-account-open');
    expect(step(guide, 'id-egyptians').text.en).not.toMatch(EN_REPORT);
    expect(step(guide, 'id-egyptians').text.ar).not.toMatch(AR_REPORT);
  });
});

describe('the words that are added', () => {
  it('give the month of the report, in English and Arabic', () => {
    const hours = step(get('bank-account-open'), 'hours-bank');
    expect(hours.text.en).toMatch(/ \(From a March 2026 news report\.\)$/);
    expect(hours.text.ar).toMatch(/ \(من خبر صحفي في مارس 2026\.\)$/);
  });

  it('say "an" before a month that starts with a vowel', () => {
    const make = (date: string): Source => ({ id: 'n', title: { en: 'T', ar: 'ع' }, publisher: { en: 'P', ar: 'ن' }, url: 'https://www.youm7.com/story/1', publishedDate: date, checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'founder', scope: { en: 'S', ar: 'م' } });
    const said = (date: string) => withNewsFraming([{ ...get('bank-account-open'), basis: undefined, sources: [make(date)], steps: [{ id: 'x', sourceId: 'n', text: { en: 'Do X.', ar: 'اعمل X.' } }] }])[0].steps[0].text.en;
    expect(said('2023-08-22')).toBe('Do X. (From an August 2023 news report.)');
    expect(said('2025-04-02')).toBe('Do X. (From an April 2025 news report.)');
    expect(said('2026-10-29')).toBe('Do X. (From an October 2026 news report.)');
    expect(said('2026-06-08')).toBe('Do X. (From a June 2026 news report.)');
    expect(said('2026-09-03')).toBe('Do X. (From a September 2026 news report.)');
  });

  it('do not repeat what a step already says', () => {
    const traffic = step(get('vehicle-licence-renew'), 'hours-traffic');
    expect(traffic.text.en).not.toContain('(From a');
    expect(traffic.text.ar).not.toContain('(من خبر صحفي');
    expect(traffic.text.en.match(/news report/g)).toHaveLength(1);
  });

  it('add only the language that lacks them', () => {
    const source: Source = { id: 'n', title: { en: 'T', ar: 'ع' }, publisher: { en: 'P', ar: 'ن' }, url: 'https://www.youm7.com/story/1', publishedDate: '2025-05-07', checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'founder', scope: { en: 'S', ar: 'م' } };
    const guide = { ...get('bank-account-open'), basis: undefined, sources: [source], steps: [{ id: 'x', sourceId: 'n', text: { en: 'A 2025 news report says X.', ar: 'بيتقال إن X.' } }] };
    const [framed] = withNewsFraming([guide]);
    expect(framed.steps[0].text.en).toBe('A 2025 news report says X.');
    expect(framed.steps[0].text.ar).toBe('بيتقال إن X. (من خبر صحفي في مايو 2025.)');
  });

  it('leave out the month when the report shows no date', () => {
    const source: Source = { id: 'n', title: { en: 'T', ar: 'ع' }, publisher: { en: 'P', ar: 'ن' }, url: 'https://www.elbalad.news/1', publishedDate: null, checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'founder', scope: { en: 'S', ar: 'م' } };
    const guide = { ...get('bank-account-open'), basis: undefined, sources: [source], steps: [{ id: 'x', sourceId: 'n', text: { en: 'Do X.', ar: 'اعمل X.' } }] };
    const [framed] = withNewsFraming([guide]);
    expect(framed.steps[0].text.en).toBe('Do X. (From a news report.)');
    expect(framed.steps[0].text.ar).toBe('اعمل X. (من خبر صحفي.)');
  });

  it('leave a guide that has its own note alone', () => {
    const guide = get('gas-new-connection');
    const [same] = withNewsFraming([guide]);
    expect(same).toBe(guide);
    expect(guide.steps.some(item => item.text.en.includes('(From a'))).toBe(false);
  });
});
