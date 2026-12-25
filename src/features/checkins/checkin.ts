import type { Observation, Stance } from '@/features/consensus/consensus';
import type { CostReport } from '@/features/costs/costs';
import { findIssues, type Issue } from '@/features/share/redaction';

/** One person's quick report on one step: it went as listed, or it was different. */
export type CheckIn = {
  stepId: string; stance: Stance; note: string; at: string;
  /** What the step cost, in EGP, if the person said. */
  cost?: number;
  /**
   * The account that wrote or chose to send this check-in. Without it the check-in is a guest draft: it stays on
   * this device, and signing in does not send it. Only the person's own tap on "Send it" (or writing it while signed in) sets it.
   */
  by?: string;
};

export const NOTE_MAX = 280;

/** The claim a check-in speaks to: one step of one procedure. */
export const claimKey = (procedureId: string, stepId: string) => `${procedureId}:${stepId}`;

export function noteIssues(note: string): Issue[] {
  // The word about rude language is for shared stories, which other people read.
  return findIssues({ note }).filter(issue => issue.kind !== 'insult');
}

/**
 * Whether a check-in could be shared later. "As listed" always can. "Different" can when the note is
 * within the length limit and has no ID, phone, email or long number in it.
 */
export function isShareable(checkIn: CheckIn): boolean {
  if (checkIn.stance === 'same') return true;
  if (checkIn.note.length > NOTE_MAX) return false;
  return !noteIssues(checkIn.note).some(issue => issue.severity === 'fix');
}

/**
 * Turn a check-in into the observation the agreement logic counts. The account id comes from the
 * caller (the real signed-in account later). Institution and area default to values that never
 * match a scope filter, so an unlocated check-in can only count in an unscoped tally.
 */
export function toObservation(checkIn: CheckIn, context: { accountId: string; institution?: string; area?: string }): Observation {
  return {
    accountId: context.accountId,
    stance: checkIn.stance,
    at: checkIn.at,
    institution: context.institution ?? 'unspecified',
    area: context.area ?? 'unspecified',
  };
}

/** The cost report in a check-in, if the person gave an amount. Place defaults work as for toObservation. */
export function toCostReport(checkIn: CheckIn, context: { accountId: string; institution?: string; area?: string }): CostReport | null {
  if (checkIn.cost === undefined) return null;
  return {
    accountId: context.accountId,
    amountEgp: checkIn.cost,
    at: checkIn.at,
    institution: context.institution ?? 'unspecified',
    area: context.area ?? 'unspecified',
  };
}
