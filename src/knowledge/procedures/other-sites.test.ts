import { describe, expect, it } from 'vitest';
import type { Audience } from '@/features/audience/audience';
import { searchProcedures } from '@/features/search/search';
import { isTrustedUrl } from '@/knowledge/sources/allowlist';
import { catalog } from './catalog';
import { evaluate, validateCatalog } from './evaluate';
import { otherSiteProcedures } from './other-sites';

const FRESH = new Date('2026-12-05T10:00:00Z');
const HOSTS: Record<string, string> = {
  'military-travel-permit': 'tagned.mod.gov.eg',
  'military-study-deferment': 'tagned.mod.gov.eg',
  'landline-new': 'te.eg',
  'water-contract-end': 'www.hcww.com.eg',
  'degree-equivalence': 'equ.scu.eg',
  'refugee-registration': 'help.unhcr.org',
  'sudanese-unhcr-appointment': 'help.unhcr.org',
  'asylum-residence-permit': 'help.unhcr.org',
};
// The two UNHCR services for Sudanese people and asylum-based residence were read on 9 December.
const READ_LATER: Record<string, { checkedAt: string; reviewBy: string }> = {
  'sudanese-unhcr-appointment': { checkedAt: '2026-12-09', reviewBy: '2027-01-08' },
  'asylum-residence-permit': { checkedAt: '2026-12-09', reviewBy: '2027-01-08' },
};
const readOn = (id: string) => READ_LATER[id] ?? { checkedAt: '2026-12-03', reviewBy: '2027-01-02' };

const get = (id: string) => {
  const procedure = otherSiteProcedures.find(item => item.id === id);
  if (!procedure) throw new Error(`missing ${id}`);
  return procedure;
};
const top = (query: string, language: 'en' | 'ar' = 'en') => searchProcedures(catalog, query, language).map(hit => hit.procedure.id);

describe('services from the sites approved on 3 December', () => {
  it('are in the catalog, which still passes its checks', () => {
    expect(otherSiteProcedures.map(procedure => procedure.id)).toEqual(Object.keys(HOSTS));
    // The catalog adds opening hours to some services (hours.ts), so they are matched by id.
    for (const procedure of otherSiteProcedures) expect(catalog.map(p => p.id)).toContain(procedure.id);
    expect(validateCatalog(catalog)).toEqual([]);
  });

  it('cite only the approved site for each, dated the day it was read', () => {
    for (const [id, host] of Object.entries(HOSTS)) {
      for (const source of get(id).sources) {
        expect(new URL(source.url).hostname).toBe(host);
        expect(isTrustedUrl(source.url), source.url).toBe(true);
        expect({ checkedAt: source.checkedAt, reviewBy: source.reviewBy }, id).toEqual(readOn(id));
      }
    }
  });

  it('trust the approved hosts and not their wider domains', () => {
    for (const url of ['https://mod.gov.eg/page', 'https://scu.eg/page', 'https://unhcr.org/page', 'https://nothcww.com.eg/page', 'https://te.eg.evil.example/page']) {
      expect(isTrustedUrl(url), url).toBe(false);
    }
  });

  it('state a fee only where the page does', () => {
    expect(get('landline-new').fees.map(fee => fee.amountEgp)).toEqual([44, 150, 8, 250]);
    expect(get('degree-equivalence').fees.map(fee => fee.amountEgp)).toEqual([1500, 2500, 2500, 3000, 945]);
    for (const id of ['military-travel-permit', 'military-study-deferment', 'water-contract-end', 'refugee-registration', 'sudanese-unhcr-appointment', 'asylum-residence-permit']) expect(get(id).fees, id).toEqual([]);
  });

  it('apply to their audience and are withheld after the review-by day', () => {
    expect(get('refugee-registration').audiences).toEqual(['expat']);
    for (const procedure of otherSiteProcedures) {
      const audience: Audience = procedure.audiences[0];
      expect(evaluate(procedure, {}, FRESH, audience).status, procedure.id).toBe('supported');
      const dayAfter = new Date(`${readOn(procedure.id).reviewBy}T23:59:59Z`);
      dayAfter.setUTCDate(dayAfter.getUTCDate() + 1);
      expect(evaluate(procedure, {}, dayAfter, audience).status, procedure.id).toBe('stale');
    }
  });

  it('are found by everyday questions', () => {
    expect(top('I need a new landline')[0]).toBe('landline-new');
    expect(top('end my water contract')[0]).toBe('water-contract-end');
    expect(top('عايز أرفع عداد المياه', 'ar')[0]).toBe('water-contract-end');
    expect(top('postpone my military service')[0]).toBe('military-study-deferment');
    expect(top('تأجيل التجنيد', 'ar')[0]).toBe('military-study-deferment');
    expect(top('foreign degree equivalence')[0]).toBe('degree-equivalence');
    expect(top('refugee registration')[0]).toBe('refugee-registration');
  });

  it('do not answer neighbouring questions we have no page for', () => {
    expect(top('get internet at home')).toEqual(['home-internet-new']);
    expect(top('how do I pay my gas bill')).toEqual([]);
    expect(top('عايز أركب عداد مياه', 'ar')[0]).toBe('water-new-connection');
    expect(top('Get electricity and water in my name')).toEqual(['water-name-change']);
  });

  it('use no search keyword that another procedure already uses', () => {
    const added = new Set(Object.keys(HOSTS));
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const procedure of catalog) {
      for (const language of ['en', 'ar'] as const) {
        for (const keyword of procedure.keywords[language]) {
          const key = `${language}:${keyword.toLowerCase()}`;
          const other = seen.get(key);
          if (other && other !== procedure.id && (added.has(procedure.id) || added.has(other))) clashes.push(`${key} (${other}, ${procedure.id})`);
          seen.set(key, procedure.id);
        }
      }
    }
    expect(clashes).toEqual([]);
  });
});

describe('Sudanese people and asylum-based residence', () => {
  const text = (id: string) => get(id).steps.map(step => step.text.en).join(' ');

  it('keep the conditions of the online tool, so it is never offered to people it does not cover', () => {
    const steps = text('sudanese-unhcr-appointment');
    expect(steps).toMatch(/after April 2024/);
    expect(steps).toMatch(/18 or older/);
    expect(steps).toMatch(/first registration/);
    expect(steps).toMatch(/already registered/);
    expect(steps).toMatch(/Egyptian phone number/);
  });

  it('say that an asylum residence application needs an appointment and goes only to the assigned office', () => {
    const steps = text('asylum-residence-permit');
    expect(steps).toMatch(/not accepted without it/);
    expect(steps).toMatch(/only to the immigration office named/);
    expect(steps).toMatch(/at least 3 months/);
  });

  it('leave out what UNHCR contradicts itself on or does not say, and name each gap', () => {
    const appointment = get('sudanese-unhcr-appointment').notEstablished.map(item => item.en).join(' ');
    expect(appointment).toContain('0227390400');
    expect(appointment).toMatch(/cancelled or changed/);
    expect(text('sudanese-unhcr-appointment')).not.toContain('0227390400');
    const residence = get('asylum-residence-permit').notEstablished.map(item => item.en).join(' ');
    expect(residence).toMatch(/only at Abbasiya or at the branch offices/);
    expect(residence).toMatch(/Ministry of Interior/);
    expect(residence).toMatch(/How long a permit lasts/);
  });

  it('are found by what Sudanese people and refugees ask, in both languages, without taking over other searches', () => {
    expect(top('I am Sudanese, how do I register with UNHCR')[0]).toBe('sudanese-unhcr-appointment');
    expect(top('أنا سوداني عايز أسجل في المفوضية', 'ar')[0]).toBe('sudanese-unhcr-appointment');
    expect(top('residence permit for asylum seekers')[0]).toBe('asylum-residence-permit');
    expect(top('إقامة لاجئ', 'ar')[0]).toBe('asylum-residence-permit');
    expect(top('refugee registration')[0]).toBe('refugee-registration');
    expect(top('renew residence')[0]).not.toBe('sudanese-unhcr-appointment');
    expect(top('renew residence')[0]).not.toBe('asylum-residence-permit');
  });
});
