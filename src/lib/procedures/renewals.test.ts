import { describe, expect, it } from 'vitest';
import { catalog } from './catalog';
import { RENEWALS, withRenewals } from './renewals';

const sources = catalog.flatMap(procedure => procedure.sources);
const renewed = new Set<string>(RENEWALS.flatMap(round => round.ids));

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

  it('keeps the 30-day review policy', () => {
    for (const round of RENEWALS) {
      const days = (Date.parse(round.reviewBy) - Date.parse(round.checkedAt)) / 86_400_000;
      expect(days).toBe(30);
    }
  });

  it('does not touch a source that was not re-checked', () => {
    const other = { ...catalog[0], sources: [{ ...sources[0], id: 'not-renewed', checkedAt: '2026-12-01', reviewBy: '2026-12-31' }] };
    expect(withRenewals([other])[0].sources[0]).toMatchObject({ checkedAt: '2026-12-01', reviewBy: '2026-12-31' });
  });
});
