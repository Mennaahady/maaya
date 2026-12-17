import { describe, expect, it } from 'vitest';
import { catalog } from './catalog';
import { RENEWALS, withRenewals } from './renewals';

const sources = catalog.flatMap(procedure => procedure.sources);
const renewed = new Set<string>(RENEWALS.flatMap(round => round.ids));

/** Ministries, authorities, state holding companies and the Central Bank. News sites, charities, companies and agencies abroad are not. */
const isGovernment = (url: string) => /^https?:\/\/([a-z0-9-]+\.)*(gov\.eg|cbe\.org\.eg|hcww\.com\.eg)(\/|$)/.test(url);
const MONEY = /EGP|LE \d|pounds?\b|piastres?|US\$|USD|\$\d|dollars?/i;
const priced = new Set(catalog.flatMap(procedure => [
  ...procedure.fees.map(fee => fee.sourceId),
  ...procedure.steps.filter(step => MONEY.test(step.text.en)).map(step => step.sourceId),
]));
const statesPrice = (id: string) => priced.has(id);

describe('renewed sources', () => {
  it('names only sources that are in the catalog', () => {
    const known = new Set(sources.map(source => source.id));
    expect([...renewed].filter(id => !known.has(id))).toEqual([]);
  });

  it('gives a renewed source the dates of its latest check, and leaves its id alone', () => {
    const round = RENEWALS[RENEWALS.length - 1];
    for (const source of sources.filter(item => item.id === round.ids[0])) {
      expect(source).toMatchObject({ id: round.ids[0], checkedAt: round.checkedAt, reviewBy: round.reviewBy });
    }
  });

  it('gives 90 days only to a government page that states no price, and 30 to everything else', () => {
    for (const source of sources) {
      const days = (Date.parse(source.reviewBy) - Date.parse(source.checkedAt)) / 86_400_000;
      const limit = isGovernment(source.url) && !statesPrice(source.id) ? 90 : 30;
      expect(days, source.id).toBeLessThanOrEqual(limit);
    }
  });

  it('does not let more than a fifth of the sources fall due on the same day', () => {
    const days = new Map<string, Set<string>>();
    for (const source of sources) days.set(source.reviewBy, (days.get(source.reviewBy) ?? new Set()).add(source.id));
    const total = new Set(sources.map(source => source.id)).size;
    for (const [day, ids] of days) expect(ids.size, day).toBeLessThanOrEqual(total / 5);
  });

  it('does not touch a source that was not re-checked', () => {
    const other = { ...catalog[0], sources: [{ ...sources[0], id: 'not-renewed', checkedAt: '2026-12-01', reviewBy: '2026-12-31' }] };
    expect(withRenewals([other])[0].sources[0]).toMatchObject({ checkedAt: '2026-12-01', reviewBy: '2026-12-31' });
  });
});
