import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { OFFICES, OFFICE_REPORT_SERVICES } from './offices';

const DESKS = ['city-stars', 'maxim-mall'];

describe('offices', () => {
  it('every office except the two desks is a step of passport-offices-cairo', () => {
    const service = catalog.find((p) => p.id === 'passport-offices-cairo');
    expect(service).toBeDefined();
    const stepIds = service!.steps.map((s) => s.id);
    const regular = OFFICES.filter((o) => !DESKS.includes(o.id));
    expect(regular).toHaveLength(10);
    for (const o of regular) expect(stepIds).toContain(o.id);
    expect(OFFICES.map((o) => o.id)).toEqual(expect.arrayContaining(DESKS));
  });

  it('has an English and an Arabic name for each office', () => {
    for (const o of OFFICES) {
      expect(o.name.en.trim().length).toBeGreaterThan(0);
      expect(o.name.ar).toMatch(/[ء-ي]/);
    }
  });

  it('lists the six services that show the panel, all in the catalog', () => {
    expect(OFFICE_REPORT_SERVICES).toHaveLength(6);
    for (const id of OFFICE_REPORT_SERVICES) expect(catalog.some((p) => p.id === id)).toBe(true);
  });
});
