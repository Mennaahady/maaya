import type { Procedure } from '@/knowledge/procedures/types';
import { aiSummaryEnabled } from '@/infrastructure/http/switches';
import { plusEnabled } from '@/features/plus/server';

/** A source this close to its review-by day (or past it) needs a person to re-read the official page. */
export const EXPIRY_WARNING_DAYS = 7;

export type SourceHealth = { id: string; procedure: string; reviewBy: string; daysLeft: number; state: 'fresh' | 'expiring' | 'expired' };

export type Health = {
  /** "ok", or "attention" when a source has expired or is about to. Uptime checks should alert on anything but "ok". */
  status: 'ok' | 'attention';
  time: string;
  sources: SourceHealth[];
  /** Which features are set up. Only yes or no: never a key, address or value. */
  features: { accounts: boolean; aiSummary: boolean; aiSummaryOn: boolean; sharedRateLimit: boolean; plus: boolean };
};

const DAY = 24 * 60 * 60 * 1000;
const dayStart = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** How the site is doing, for an uptime check and a weekly source-expiry alert. Contains no secrets and no personal data. */
export function buildHealth(catalog: Procedure[], env: Record<string, string | undefined> = process.env, now: Date = new Date()): Health {
  const today = dayStart(now.toISOString().slice(0, 10));
  const sources = catalog.flatMap(procedure => procedure.sources.map(source => {
    const daysLeft = Math.round((dayStart(source.reviewBy) - today) / DAY);
    const state: SourceHealth['state'] = daysLeft < 0 ? 'expired' : daysLeft <= EXPIRY_WARNING_DAYS ? 'expiring' : 'fresh';
    return { id: source.id, procedure: procedure.id, reviewBy: source.reviewBy, daysLeft, state };
  })).sort((a, b) => a.daysLeft - b.daysLeft);

  return {
    status: sources.some(source => source.state !== 'fresh') ? 'attention' : 'ok',
    time: now.toISOString(),
    sources,
    features: {
      accounts: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      aiSummary: Boolean(env.ANTHROPIC_API_KEY),
      aiSummaryOn: aiSummaryEnabled(env),
      // The limit shared across servers needs Supabase and a secret. Without both only each server's own limit applies.
      sharedRateLimit: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY && (env.RATE_LIMIT_SECRET || env.ANTHROPIC_API_KEY)),
      // Plus can be bought only when the payment keys, the database key and the website address are all set.
      plus: plusEnabled(env),
    },
  };
}
