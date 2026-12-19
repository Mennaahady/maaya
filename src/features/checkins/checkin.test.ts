import { describe, expect, it } from 'vitest';
import { computeConsensus } from '@/features/consensus/consensus';
import { summarizeCosts } from '@/features/costs/costs';
import { claimKey, isShareable, noteIssues, NOTE_MAX, toCostReport, toObservation, type CheckIn } from './checkin';

const NOW = new Date('2026-11-29T12:00:00Z');
const same: CheckIn = { stepId: 'sign-in', stance: 'same', note: '', at: '2026-11-20T09:00:00Z' };

describe('claimKey', () => {
  it('names one step of one procedure', () => {
    expect(claimKey('remote-general-poa-cases', 'sign-in')).toBe('remote-general-poa-cases:sign-in');
  });
});

describe('isShareable', () => {
  it('always allows "as listed", even with no note', () => {
    expect(isShareable(same)).toBe(true);
  });

  it('allows "different" with a clean note or no note', () => {
    expect(isShareable({ ...same, stance: 'different', note: 'They asked for a second copy.' })).toBe(true);
    expect(isShareable({ ...same, stance: 'different', note: '' })).toBe(true);
  });

  it('blocks a note with a phone number, ID or email, but not one that only mentions a person or an allegation', () => {
    expect(isShareable({ ...same, stance: 'different', note: 'Call 01012345678' })).toBe(false);
    expect(isShareable({ ...same, stance: 'different', note: 'ID 29901011234567' })).toBe(false);
    expect(isShareable({ ...same, stance: 'different', note: 'mail me at a@b.com' })).toBe(false);
    expect(isShareable({ ...same, stance: 'different', note: 'Mr. Hassan asked for a bribe' })).toBe(true);
  });

  it('blocks a note over the length limit', () => {
    expect(isShareable({ ...same, stance: 'different', note: 'x'.repeat(NOTE_MAX) })).toBe(true);
    expect(isShareable({ ...same, stance: 'different', note: 'x'.repeat(NOTE_MAX + 1) })).toBe(false);
  });
});

describe('noteIssues', () => {
  it('reports sensitive details with the note field', () => {
    expect(noteIssues('call 01012345678')[0]).toMatchObject({ field: 'note', kind: 'phone', severity: 'fix' });
    expect(noteIssues('')).toEqual([]);
  });
});

describe('toObservation and agreement', () => {
  it('maps a check-in to an observation with safe defaults for place', () => {
    expect(toObservation(same, { accountId: 'a1' })).toEqual({ accountId: 'a1', stance: 'same', at: same.at, institution: 'unspecified', area: 'unspecified' });
    expect(toObservation(same, { accountId: 'a1', institution: 'branch', area: 'maadi' })).toMatchObject({ institution: 'branch', area: 'maadi' });
  });

  it('feeds the agreement logic: five separate people checking "as listed" is agreed', () => {
    const observations = ['a', 'b', 'c', 'd', 'e'].map(accountId => toObservation(same, { accountId }));
    expect(computeConsensus(observations, {}, NOW)).toMatchObject({ status: 'agreed', same: 5, different: 0 });
  });

  it('shows a split when people report differently', () => {
    const different: CheckIn = { ...same, stance: 'different' };
    const observations = [
      ...['a', 'b', 'c'].map(accountId => toObservation(same, { accountId })),
      ...['d', 'e', 'f'].map(accountId => toObservation(different, { accountId })),
    ];
    expect(computeConsensus(observations, {}, NOW)).toMatchObject({ status: 'split', same: 3, different: 3 });
  });
});

describe('toCostReport', () => {
  it('is null when the person gave no amount', () => {
    expect(toCostReport(same, { accountId: 'a1' })).toBeNull();
  });

  it('carries the amount, date and safe place defaults', () => {
    expect(toCostReport({ ...same, cost: 150 }, { accountId: 'a1' })).toEqual({ accountId: 'a1', amountEgp: 150, at: same.at, institution: 'unspecified', area: 'unspecified' });
  });

  it('feeds the cost summary: five separate people give a range', () => {
    const reports = [100, 120, 150, 180, 200].map((cost, i) => toCostReport({ ...same, cost }, { accountId: `p${i}` })!);
    expect(summarizeCosts(reports, {}, NOW)).toMatchObject({ status: 'reported', n: 5, median: 150 });
  });
});

describe('a check-in note', () => {
  it('is not marked for rude words: the note on those is for shared stories only', () => {
    expect(noteIssues('the clerk was an idiot')).toEqual([]);
  });
});
