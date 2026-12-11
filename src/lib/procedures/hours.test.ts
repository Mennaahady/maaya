import { describe, expect, it } from 'vitest';
import { catalog } from './catalog';
import { places } from './hours';

describe('opening hours by place', () => {
  it('names only services that exist, and adds every hours step and source to each of them', () => {
    for (const place of places) {
      expect(place.procedureIds).toContain(place.hoursWords.procedureId);
      for (const id of place.procedureIds) {
        const procedure = catalog.find(p => p.id === id);
        expect(procedure, id).toBeDefined();
        for (const step of place.steps) expect(procedure!.steps.map(s => s.id), id).toContain(step.id);
        for (const source of place.sources) expect(procedure!.sources.map(s => s.id), id).toContain(source.id);
      }
    }
  });

  it('gives traffic units the Friday closing and the Ramadan hours', () => {
    const renew = catalog.find(p => p.id === 'vehicle-licence-renew')!;
    const text = renew.steps.map(s => s.text.en).join(' ');
    expect(text).toContain('closed on Friday');
    expect(text).toContain('9 a.m. to 2 p.m.');
  });

  it('leaves services that do not send anyone to the place alone', () => {
    const fines = catalog.find(p => p.id === 'vehicle-fines-check')!;
    expect(fines.steps.some(s => s.id.startsWith('hours-'))).toBe(false);
  });
});
