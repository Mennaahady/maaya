import { describe, expect, it } from 'vitest';
import { rankPlaces, summarizeRatings, verdictOf, type PlaceRatingReport, type RatingSummary } from './ratings';

const NOW = new Date('2026-12-01T10:00:00Z');
const report = (accountId: string, stars: number, at = '2026-11-20T10:00:00Z', placeId = 'osm-node-1'): PlaceRatingReport => ({ accountId, placeId, stars, at });

describe('summarizeRatings', () => {
  it('shows nothing until five different people have rated', () => {
    const four = ['a', 'b', 'c', 'd'].map(id => report(id, 5));
    expect(summarizeRatings(four, 'osm-node-1', NOW)).toEqual({ status: 'insufficient', count: 4, needed: 5 });
  });

  it('gives the mean to one decimal and the spread once there are enough', () => {
    const five = [5, 5, 4, 4, 3].map((stars, index) => report(`p${index}`, stars));
    expect(summarizeRatings(five, 'osm-node-1', NOW)).toEqual({ status: 'ok', count: 5, mean: 4.2, distribution: { 1: 0, 2: 0, 3: 1, 4: 2, 5: 2 } });
  });

  it('counts one person once, using their latest rating', () => {
    const reports = [report('a', 1, '2026-10-01T10:00:00Z'), report('a', 5, '2026-11-25T10:00:00Z'), ...['b', 'c', 'd', 'e'].map(id => report(id, 5))];
    expect(summarizeRatings(reports, 'osm-node-1', NOW)).toMatchObject({ status: 'ok', count: 5, mean: 5 });
    expect(summarizeRatings(Array.from({ length: 10 }, () => report('same', 5)), 'osm-node-1', NOW)).toMatchObject({ status: 'insufficient', count: 1 });
  });

  it('ignores other places, old ratings, future ratings and ratings outside 1 to 5', () => {
    const noise = [report('a', 5, '2026-11-20T10:00:00Z', 'other'), report('b', 5, '2024-01-01T00:00:00Z'), report('c', 5, '2027-01-01T00:00:00Z'), report('d', 0), report('e', 6), report('f', 4.5), report('g', 5, 'soon')];
    expect(summarizeRatings(noise, 'osm-node-1', NOW)).toMatchObject({ status: 'insufficient', count: 0 });
  });
});

describe('verdictOf', () => {
  const of = (...stars: number[]) => verdictOf(summarizeRatings(stars.map((value, index) => report(`v${index}`, value)), 'osm-node-1', NOW));

  it('says which way two thirds or more of the people leaned', () => {
    expect(of(5, 5, 4, 4, 1, 1)).toBe('good');
    expect(of(1, 1, 2, 2, 5, 5)).toBe('poor');
    expect(of(3, 3, 3, 3, 5, 1)).toBe('okay');
  });

  it('says mixed when no side reaches two thirds', () => {
    expect(of(5, 5, 4, 1, 1, 2)).toBe('mixed');
    expect(of(5, 4, 3, 3, 2, 1)).toBe('mixed');
  });

  it('says nothing until enough people have rated', () => {
    expect(of(5, 5, 5, 5)).toBeNull();
  });
});

describe('rankPlaces', () => {
  const items = [{ place: { id: 'far-good' }, meters: 900 }, { place: { id: 'near-none' }, meters: 100 }, { place: { id: 'mid-ok' }, meters: 400 }, { place: { id: 'near-best' }, meters: 300 }];
  const ok = (mean: number, count = 5): RatingSummary => ({ status: 'ok', count, mean, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
  const summaries = { 'far-good': ok(4.8), 'mid-ok': ok(3.5), 'near-best': ok(4.8, 20), 'near-none': { status: 'insufficient', count: 1, needed: 5 } as RatingSummary };

  it('orders by distance in closest mode', () => {
    expect(rankPlaces(items, summaries, 'closest').map(i => i.place.id)).toEqual(['near-none', 'near-best', 'mid-ok', 'far-good']);
  });

  it('puts well-rated places first in rated mode, ties by count, and unrated places after by distance', () => {
    expect(rankPlaces(items, summaries, 'rated').map(i => i.place.id)).toEqual(['near-best', 'far-good', 'mid-ok', 'near-none']);
  });

  it('does not rank an unrated place below a rated bad one by treating it as bad', () => {
    expect(rankPlaces(items, { 'mid-ok': ok(1.2) }, 'rated').map(i => i.place.id)[0]).toBe('mid-ok');
  });
});
