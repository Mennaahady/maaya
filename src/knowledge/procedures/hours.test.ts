import { describe, expect, it } from 'vitest';
import { catalog } from './catalog';
import { places } from './hours';

describe('opening hours by place', () => {
  it('names only services that exist, and adds every hours step and source to each of them', () => {
    for (const place of places) {
      for (const word of place.hoursWords) expect(place.procedureIds).toContain(word.procedureId);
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

  it('gives the passports administration its official hours, for passports and residence alike', () => {
    for (const id of ['passport-new', 'residence-apply', 'tourist-stay-extension', 'asylum-residence-permit']) {
      const text = catalog.find(p => p.id === id)!.steps.map(s => s.text.en).join(' ');
      expect(text, id).toContain('8 a.m. to 2:30 p.m.');
    }
  });

  it('gives notary, social insurance and labour offices their days', () => {
    const text = (id: string) => catalog.find(p => p.id === id)!.steps.map(s => s.text.en).join(' ');
    expect(text('travel-declaration-wife')).toContain('morning shift as 9 a.m. to 2 p.m.');
    expect(text('new-job-insurance')).toContain('Sunday to Thursday, 8 a.m. to 3 p.m.');
    expect(text('foreigner-work-permit')).toContain('Sunday to Thursday, 9 a.m. to 2 p.m.');
  });

  it('gives phone shops their winter hours and banks their hours', () => {
    const text = (id: string) => catalog.find(p => p.id === id)!.steps.map(s => s.text.en).join(' ');
    expect(text('home-internet-new')).toContain('Friday 2 to 11 p.m.');
    expect(text('bank-account-open')).toContain('8:30 a.m. to 3 p.m.');
    expect(text('health-insurance-family')).toContain('8 a.m. to 8 p.m.');
  });

  it('leaves services that do not send anyone to the place alone', () => {
    const fines = catalog.find(p => p.id === 'vehicle-fines-check')!;
    expect(fines.steps.some(s => s.id.startsWith('hours-'))).toBe(false);
  });
});
