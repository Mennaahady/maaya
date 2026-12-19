import { describe, expect, it } from 'vitest';
import { MAX_AMOUNT_EGP, parseAmount, summarizeCosts, type CostReport } from './costs';

const NOW = new Date('2026-12-01T12:00:00Z');
const base = { institution: 'branch', area: 'maadi' };

function reports(amounts: number[], at = '2026-11-10', prefix = 'p'): CostReport[] {
  return amounts.map((amountEgp, i) => ({ ...base, accountId: `${prefix}-${i}`, amountEgp, at }));
}

describe('parseAmount', () => {
  it('reads plain, decimal and separated numbers', () => {
    expect(parseAmount('150')).toBe(150);
    expect(parseAmount('1,250')).toBe(1250);
    expect(parseAmount(' 99.5 ')).toBe(99.5);
  });

  it('reads Arabic-Indic digits', () => {
    expect(parseAmount('١٥٠')).toBe(150);
    expect(parseAmount('١٢٥٠٫٥')).toBe(1250.5);
  });

  it('rejects zero, negatives, text, too many decimals and absurd amounts', () => {
    for (const bad of ['', '0', '-5', 'abc', '12abc', '1.234', '1.2.3']) expect(parseAmount(bad)).toBeNull();
    expect(parseAmount(String(MAX_AMOUNT_EGP))).toBe(MAX_AMOUNT_EGP);
    expect(parseAmount(String(MAX_AMOUNT_EGP + 1))).toBeNull();
  });
});

describe('summarizeCosts', () => {
  it('shows no range below the minimum number of people, but still counts them', () => {
    expect(summarizeCosts(reports([100, 120, 150, 180]), {}, NOW)).toMatchObject({ status: 'insufficient', n: 4, low: null, median: null, high: null });
  });

  it('reports the middle half and the median once there are enough people', () => {
    const result = summarizeCosts(reports([100, 120, 150, 180, 200]), {}, NOW);
    expect(result).toMatchObject({ status: 'reported', n: 5, low: 120, median: 150, high: 180 });
    expect(result.lastReportedAt).toBe('2026-11-10');
  });

  it('is not moved by one typo or outlier', () => {
    const withOutlier = summarizeCosts(reports([100, 120, 150, 180, 200, 100000]), {}, NOW);
    expect(withOutlier.high).toBeLessThan(1000);
    expect(withOutlier.n).toBe(6);
  });

  it('counts each person once, using their latest report', () => {
    const repeated: CostReport[] = [
      ...reports([100, 120, 150, 180], '2026-11-01', 'p'),
      { ...base, accountId: 'p-0', amountEgp: 999, at: '2026-11-20' },
    ];
    const result = summarizeCosts(repeated, {}, NOW);
    expect(result.n).toBe(4);
    expect(result.status).toBe('insufficient');
  });

  it('ignores old, future, unreadable and invalid reports', () => {
    const odd: CostReport[] = [
      ...reports([100, 120, 150], '2026-11-10', 'ok'),
      ...reports([500], '2026-05-01', 'old'),
      ...reports([500], '2027-02-01', 'future'),
      ...reports([500], 'last week', 'junk'),
      { ...base, accountId: 'neg', amountEgp: -5, at: '2026-11-10' },
      { ...base, accountId: 'nan', amountEgp: Number.NaN, at: '2026-11-10' },
      { ...base, accountId: 'huge', amountEgp: MAX_AMOUNT_EGP + 1, at: '2026-11-10' },
    ];
    expect(summarizeCosts(odd, {}, NOW).n).toBe(3);
  });

  it('can be limited to one office and area, and reports the thresholds it used', () => {
    const elsewhere = reports([900, 950, 1000, 1050, 1100], '2026-11-10', 'z').map(r => ({ ...r, area: 'zamalek' }));
    const all = [...reports([100, 120, 150, 180, 200]), ...elsewhere];
    expect(summarizeCosts(all, { scope: { area: 'maadi' } }, NOW)).toMatchObject({ n: 5, median: 150 });
    expect(summarizeCosts(all, { scope: { institution: 'passport-office' } }, NOW).n).toBe(0);
    const custom = summarizeCosts(reports([100, 200, 300]), { minReports: 3, windowMonths: 1 }, NOW);
    expect(custom).toMatchObject({ status: 'reported', median: 200, minReports: 3 });
    expect(custom.window).toEqual({ from: '2026-11-01', to: '2026-12-01' });
  });
});
