import { normalizeDigits } from '@/features/share/redaction';

/** Largest amount accepted for a single report. It catches typos such as an extra zero. */
export const MAX_AMOUNT_EGP = 1_000_000;

/**
 * Read an amount in Egyptian pounds from what a person typed. Accepts Arabic-Indic digits and
 * thousands separators; returns null for anything that is not a whole or decimal number above 0.
 */
export function parseAmount(input: string): number | null {
  const cleaned = normalizeDigits(input).replace(/[,\s٬]/g, '').replace('٫', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return amount > 0 && amount <= MAX_AMOUNT_EGP ? amount : null;
}

/** One person's report of what something cost them, in EGP. */
export type CostReport = { accountId: string; amountEgp: number; at: string; institution: string; area: string };

export type CostOptions = {
  windowMonths: number;
  /** Fewest separate people before any range is shown. */
  minReports: number;
  scope?: { institution?: string; area?: string };
};

/** Proposed starting values, matching the agreement logic. Guesses to validate in the beta. */
export const DEFAULT_COST_OPTIONS: CostOptions = { windowMonths: 6, minReports: 5 };

export type CostSummary = {
  status: 'insufficient' | 'reported';
  /** Separate people counted. */
  n: number;
  /** Typical range (the middle half of reports) and the median. Null until there are enough reports. */
  low: number | null;
  median: number | null;
  high: number | null;
  lastReportedAt: string | null;
  window: { from: string; to: string };
  minReports: number;
};

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

function percentile(sorted: number[], p: number): number {
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  return Math.round(sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower));
}

/**
 * Summarise what people paid. Each person counts once (their latest report in the window). Reports
 * with an invalid amount, a future date, an unreadable date, or outside the scope are ignored. The
 * range is the middle half (25th to 75th percentile) so one typo or one outlier does not move it.
 */
export function summarizeCosts(reports: CostReport[], options: Partial<CostOptions> = {}, now: Date = new Date()): CostSummary {
  const config: CostOptions = { ...DEFAULT_COST_OPTIONS, ...options };
  const from = new Date(now);
  from.setUTCMonth(from.getUTCMonth() - config.windowMonths);

  const latest = new Map<string, { amount: number; time: number; at: string }>();
  for (const report of reports) {
    const time = Date.parse(report.at);
    if (Number.isNaN(time) || time < from.getTime() || time > now.getTime()) continue;
    if (!Number.isFinite(report.amountEgp) || report.amountEgp <= 0 || report.amountEgp > MAX_AMOUNT_EGP) continue;
    if (config.scope?.institution && report.institution !== config.scope.institution) continue;
    if (config.scope?.area && report.area !== config.scope.area) continue;
    const seen = latest.get(report.accountId);
    if (!seen || time > seen.time) latest.set(report.accountId, { amount: report.amountEgp, time, at: report.at });
  }

  const entries = [...latest.values()];
  const base = { n: entries.length, window: { from: isoDay(from), to: isoDay(now) }, minReports: config.minReports };
  const last = entries.reduce<{ time: number; at: string } | null>((best, entry) => (!best || entry.time > best.time ? entry : best), null);

  if (entries.length < config.minReports) {
    return { ...base, status: 'insufficient', low: null, median: null, high: null, lastReportedAt: last ? last.at : null };
  }
  const amounts = entries.map(entry => entry.amount).sort((a, b) => a - b);
  return {
    ...base,
    status: 'reported',
    low: percentile(amounts, 0.25),
    median: percentile(amounts, 0.5),
    high: percentile(amounts, 0.75),
    lastReportedAt: last ? last.at : null,
  };
}
