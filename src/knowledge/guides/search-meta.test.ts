import { describe, expect, it } from 'vitest';
import { guideProcedures } from './guides';
import { SEARCH_META } from './search-meta';
import { SEARCH_META_AR } from './search-meta-ar';

describe('search titles', () => {
  it('has an entry for every public guide, and none for a guide that is gone', () => {
    expect(Object.keys(SEARCH_META).sort()).toEqual(guideProcedures().map(procedure => procedure.id).sort());
  });

  it('keeps titles unique, short enough to show, and free of claims', () => {
    const entries = Object.values(SEARCH_META);
    expect(new Set(entries.map(entry => entry.title)).size).toBe(entries.length);
    for (const { title, description } of entries) {
      expect(title.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeLessThanOrEqual(125);
      expect(`${title} ${description}`).not.toMatch(/verified|official|approved/i);
    }
  });
});

describe('Arabic search titles', () => {
  it('has an entry for every public guide, and none for a guide that is gone', () => {
    expect(Object.keys(SEARCH_META_AR).sort()).toEqual(guideProcedures().map(procedure => procedure.id).sort());
  });

  it('keeps titles unique, in Arabic, short enough to show, and free of claims', () => {
    const entries = Object.values(SEARCH_META_AR);
    expect(new Set(entries.map(entry => entry.title)).size).toBe(entries.length);
    for (const { title, description } of entries) {
      expect(title).toMatch(/[\u0621-\u064a]/);
      expect(title.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeLessThanOrEqual(125);
      expect(`${title} ${description}`).not.toMatch(/رسمي|معتمد|موثق|موثّق/);
    }
  });
});
