/**
 * Community agreement on one claim, for example "they asked for an extra copy of the lease".
 *
 * This is a signal, never proof. It is always shown as a split (same vs different), with the date of
 * the last confirmation, and it never outranks an official source. See docs/AI_AGENT_SPEC.md.
 */

export type Stance = 'same' | 'different';

/** One person's report about the claim: their own story, or "I experienced this too" / "mine was different". */
export type Observation = {
  accountId: string;
  stance: Stance;
  /** ISO date or date-time. */
  at: string;
  institution: string;
  area: string;
};

export type ConsensusOptions = {
  windowMonths: number;
  /** Fewest separate people before any verdict other than "insufficient". */
  minAccounts: number;
  /** Share of people who must say the same (0 to 1) for "agreed", or different for "contradicted". */
  minShare: number;
  scope?: { institution?: string; area?: string };
};

/** Proposed starting values. They are guesses to validate in the beta, not decisions. */
export const DEFAULT_OPTIONS: ConsensusOptions = { windowMonths: 6, minAccounts: 5, minShare: 0.7 };

export type ConsensusStatus = 'agreed' | 'contradicted' | 'split' | 'insufficient';

export type Consensus = {
  status: ConsensusStatus;
  same: number;
  different: number;
  total: number;
  /** Latest "same" report inside the window, or null. */
  lastConfirmedAt: string | null;
  /** Inclusive ISO days that were counted. */
  window: { from: string; to: string };
  thresholds: { minAccounts: number; minShare: number };
};

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

function windowStart(now: Date, months: number): Date {
  const start = new Date(now);
  start.setUTCMonth(start.getUTCMonth() - months);
  return start;
}

/**
 * Count each person once (their most recent stance inside the window), ignore reports outside the
 * scope, outside the window, in the future, or with an unreadable date.
 */
export function computeConsensus(observations: Observation[], options: Partial<ConsensusOptions> = {}, now: Date = new Date()): Consensus {
  const config: ConsensusOptions = { ...DEFAULT_OPTIONS, ...options };
  const from = windowStart(now, config.windowMonths);
  const latestByAccount = new Map<string, { stance: Stance; time: number; at: string }>();

  for (const observation of observations) {
    const time = Date.parse(observation.at);
    if (Number.isNaN(time) || time < from.getTime() || time > now.getTime()) continue;
    if (config.scope?.institution && observation.institution !== config.scope.institution) continue;
    if (config.scope?.area && observation.area !== config.scope.area) continue;
    const seen = latestByAccount.get(observation.accountId);
    if (!seen || time > seen.time) latestByAccount.set(observation.accountId, { stance: observation.stance, time, at: observation.at });
  }

  let same = 0;
  let different = 0;
  let lastConfirmed: { time: number; at: string } | null = null;
  for (const entry of latestByAccount.values()) {
    if (entry.stance === 'same') {
      same += 1;
      if (!lastConfirmed || entry.time > lastConfirmed.time) lastConfirmed = { time: entry.time, at: entry.at };
    } else different += 1;
  }

  const total = same + different;
  let status: ConsensusStatus = 'insufficient';
  if (total >= config.minAccounts) {
    if (same / total >= config.minShare) status = 'agreed';
    else if (different / total >= config.minShare) status = 'contradicted';
    else status = 'split';
  }

  return {
    status,
    same,
    different,
    total,
    lastConfirmedAt: lastConfirmed ? lastConfirmed.at : null,
    window: { from: isoDay(from), to: isoDay(now) },
    thresholds: { minAccounts: config.minAccounts, minShare: config.minShare },
  };
}
