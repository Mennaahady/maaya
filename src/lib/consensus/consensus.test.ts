import { describe, expect, it } from 'vitest';
import { computeConsensus, DEFAULT_OPTIONS, type Observation, type Stance } from './consensus';

const NOW = new Date('2026-11-25T12:00:00Z');
const base = { institution: 'electricity-branch', area: 'maadi' };

function people(count: number, stance: Stance, at = '2026-10-15', prefix: string = stance): Observation[] {
  return Array.from({ length: count }, (_, i) => ({ ...base, accountId: `${prefix}-${i}`, stance, at }));
}

describe('computeConsensus', () => {
  it('stays insufficient below the minimum number of people, but still reports the counts', () => {
    const result = computeConsensus(people(4, 'same'), {}, NOW);
    expect(result).toMatchObject({ status: 'insufficient', same: 4, different: 0, total: 4 });
  });

  it('is agreed when enough separate people say the same', () => {
    const result = computeConsensus(people(5, 'same'), {}, NOW);
    expect(result).toMatchObject({ status: 'agreed', same: 5, different: 0, total: 5 });
  });

  it('treats exactly the threshold share as agreed and just under it as split', () => {
    expect(computeConsensus([...people(7, 'same'), ...people(3, 'different')], {}, NOW).status).toBe('agreed');
    expect(computeConsensus([...people(6, 'same'), ...people(4, 'different')], {}, NOW).status).toBe('split');
  });

  it('is contradicted when most people say theirs was different', () => {
    const result = computeConsensus([...people(1, 'same'), ...people(4, 'different')], {}, NOW);
    expect(result).toMatchObject({ status: 'contradicted', same: 1, different: 4 });
  });

  it('counts each person once, using their most recent stance', () => {
    const repeated: Observation[] = Array.from({ length: 10 }, (_, i) => ({ ...base, accountId: 'one-person', stance: 'same', at: `2026-10-${String(10 + i).padStart(2, '0')}` }));
    expect(computeConsensus(repeated, {}, NOW)).toMatchObject({ same: 1, total: 1, status: 'insufficient' });

    const changedMind: Observation[] = [
      { ...base, accountId: 'a', stance: 'same', at: '2026-09-01' },
      { ...base, accountId: 'a', stance: 'different', at: '2026-10-01' },
    ];
    expect(computeConsensus(changedMind, {}, NOW)).toMatchObject({ same: 0, different: 1 });
  });

  it('ignores reports older than the window and keeps those on the boundary', () => {
    const old = people(5, 'same', '2026-05-24', 'old');
    expect(computeConsensus(old, {}, NOW)).toMatchObject({ total: 0, status: 'insufficient' });
    const onBoundary = people(5, 'same', '2026-05-25T12:00:00Z', 'edge');
    expect(computeConsensus(onBoundary, {}, NOW).status).toBe('agreed');
  });

  it('ignores future-dated and unreadable dates', () => {
    const odd: Observation[] = [
      ...people(3, 'same'),
      { ...base, accountId: 'future', stance: 'same', at: '2027-01-01' },
      { ...base, accountId: 'junk', stance: 'same', at: 'last week' },
    ];
    expect(computeConsensus(odd, {}, NOW).total).toBe(3);
  });

  it('reports the latest confirmation inside the window, or null when nobody confirmed', () => {
    const mixed = [...people(2, 'same', '2026-08-01', 'early'), ...people(1, 'same', '2026-11-20', 'late'), ...people(2, 'different', '2026-11-24', 'diff')];
    expect(computeConsensus(mixed, {}, NOW).lastConfirmedAt).toBe('2026-11-20');
    expect(computeConsensus(people(3, 'different'), {}, NOW).lastConfirmedAt).toBeNull();
  });

  it('can be scoped to one office and area', () => {
    const elsewhere = people(5, 'different', '2026-10-15', 'other').map(o => ({ ...o, area: 'zamalek' }));
    const all = [...people(5, 'same'), ...elsewhere];
    expect(computeConsensus(all, {}, NOW)).toMatchObject({ total: 10, status: 'split' });
    expect(computeConsensus(all, { scope: { area: 'maadi' } }, NOW)).toMatchObject({ total: 5, status: 'agreed' });
    expect(computeConsensus(all, { scope: { institution: 'passport-office' } }, NOW).total).toBe(0);
  });

  it('lets the thresholds be changed and reports the ones it used', () => {
    const result = computeConsensus(people(3, 'same', '2026-11-10'), { minAccounts: 3, minShare: 0.9, windowMonths: 1 }, NOW);
    expect(result.status).toBe('agreed');
    expect(result.thresholds).toEqual({ minAccounts: 3, minShare: 0.9 });
    expect(result.window.from).toBe('2026-10-25');
    expect(result.window.to).toBe('2026-11-25');
  });

  it('does not mutate its input', () => {
    const input = people(5, 'same');
    const copy = structuredClone(input);
    computeConsensus(input, {}, NOW);
    expect(input).toEqual(copy);
  });

  it('exposes the proposed defaults so they can be reviewed', () => {
    expect(DEFAULT_OPTIONS).toEqual({ windowMonths: 6, minAccounts: 5, minShare: 0.7 });
  });
});
