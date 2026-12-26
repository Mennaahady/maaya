import { describe, expect, it } from 'vitest';
import { catalog, findProcedure } from '@/knowledge/procedures/catalog';
import { OFFICES } from '@/features/office-reports/offices';
import { officeFacts, PILOT_SERVICES } from './office-facts';

const NOW = new Date('2026-12-17T09:00:00Z');
const find = (id: string) => findProcedure(id) ?? null;

describe('what is known about each office', () => {
  it('has a page of facts for all 12, each claim naming an authority, a check date and a review date', () => {
    expect(OFFICES).toHaveLength(12);
    for (const office of OFFICES) {
      const facts = officeFacts(office.id, find, NOW);
      expect(facts.served.status, office.id).toBe('official');
      for (const fact of [facts.served, ...facts.services.map(service => service.fact)]) {
        if (fact.status !== 'official') throw new Error(`${office.id} has an expired fact`);
        expect(fact.authority.en).toBeTruthy();
        expect(fact.url).toMatch(/^https:\/\//);
        expect(fact.checkedAt <= fact.reviewBy).toBe(true);
      }
    }
  });

  it('never says every office does every service', () => {
    const residence = OFFICES.filter(office => officeFacts(office.id, find, NOW).services.some(service => service.id === 'residence-apply')).map(office => office.id);
    expect(residence).toEqual(['abbasiya', 'heliopolis', 'bouth', 'amireya', 'madinaty', 'new-cairo']);
    const rodElFarag = officeFacts('rod-el-farag', find, NOW);
    expect(rodElFarag.services.map(service => service.id)).toEqual(['passport-new']);
    expect(rodElFarag.notStated).toEqual(['residence-apply', 'tourist-stay-extension']);
  });

  it('gives hours only where a source states them', () => {
    expect(officeFacts('abbasiya', find, NOW).hours?.status).toBe('official');
    for (const office of OFFICES.filter(item => item.id !== 'abbasiya')) expect(officeFacts(office.id, find, NOW).hours, office.id).toBeNull();
  });

  it('withholds a claim after its review date and keeps only who to ask', () => {
    const later = new Date('2028-01-01T00:00:00Z');
    const facts = officeFacts('heliopolis', find, later);
    expect(facts.served.status).toBe('expired');
    expect('text' in facts.served).toBe(false);
    expect(facts.served.authority.en).toBeTruthy();
  });

  it('marks a claim the website keeps for Plus as locked, without its words', () => {
    const locked = (id: string) => { const procedure = catalog.find(item => item.id === id); return procedure ? { ...procedure, locked: true as const, steps: procedure.steps.map(step => ({ ...step, locked: true as const, text: { en: '', ar: '' } })) } : null; };
    const facts = officeFacts('heliopolis', locked, NOW);
    expect(facts.served.status).toBe('official');
    expect(facts.served.status === 'official' && facts.served.locked).toBe(true);
  });

  it('covers the three pilot journeys and no others', () => {
    expect(PILOT_SERVICES).toEqual(['passport-new', 'residence-apply', 'tourist-stay-extension']);
    for (const id of PILOT_SERVICES) expect(findProcedure(id)).toBeTruthy();
  });
});
