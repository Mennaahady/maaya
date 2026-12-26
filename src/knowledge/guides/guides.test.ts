// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { findGuide, guidePaths, guideProcedures, guideState } from './guides';

const day = (iso: string) => new Date(`${iso}T10:00:00Z`);

describe('guides for people who are not Egyptian', () => {
  it('lists the procedures that cover visitors or foreign residents, and no one else’s', () => {
    const ids = guideProcedures().map(procedure => procedure.id);
    expect(ids).toEqual(expect.arrayContaining(['egypt-e-visa', 'residence-apply', 'customs-visitor-allowance', 'help-numbers']));
    expect(ids).not.toContain('ration-card-replacement');
    expect(ids).not.toContain('national-id-lost');
    for (const procedure of guideProcedures()) expect(procedure.audiences.some(audience => audience !== 'egyptian')).toBe(true);
  });

  it('finds a guide by its id, and finds nothing for an id it does not have', () => {
    expect(findGuide('egypt-e-visa')?.title.en).toBe('Egypt e-Visa application');
    expect(findGuide('ration-card-replacement')).toBeNull();
    expect(findGuide('nope')).toBeNull();
  });

  it('shows steps while the sources are fresh, and withholds them once a source is overdue', () => {
    const visa = findGuide('egypt-e-visa')!;
    expect(guideState(visa, day('2026-12-09'))).toMatchObject({ kind: 'steps' });
    expect(guideState(visa, day('2027-04-01'))).toEqual({ kind: 'stale', checkedAt: '2026-12-17' });
  });

  it('puts only guides with fresh steps in the sitemap, plus the index', () => {
    const fresh = guidePaths(day('2026-12-09'));
    expect(fresh[0]).toBe('/guides');
    expect(fresh).toContain('/guides/egypt-e-visa');
    const overdue = guidePaths(day('2030-01-01'));
    expect(overdue).toEqual(['/guides', '/ar/guides']);
  });

  it('puts the Arabic page of every listed guide in the sitemap too', () => {
    const paths = guidePaths(day('2026-12-09'));
    const english = paths.filter(path => !path.startsWith('/ar/'));
    expect(paths.filter(path => path.startsWith('/ar/'))).toEqual(english.map(path => `/ar${path}`));
  });

  it('only ever lists guides that exist in the catalog', () => {
    const known = new Set(catalog.map(procedure => procedure.id));
    for (const path of guidePaths(day('2026-12-09')).filter(path => !path.endsWith('/guides'))) expect(known.has(path.replace(/^(\/ar)?\/guides\//, ''))).toBe(true);
  });
});
