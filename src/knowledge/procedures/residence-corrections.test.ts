// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { findProcedure } from './catalog';
import type { Procedure } from './types';

/** Corrections an outside legal adviser asked for in the three residence guides, 25 December 2026. */
const get = (id: string): Procedure => {
  const found = findProcedure(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};
const step = (procedure: Procedure, id: string) => {
  const found = procedure.steps.find(item => item.id === id);
  if (!found) throw new Error(`${procedure.id} has no step ${id}`);
  return found;
};
const everything = (procedure: Procedure, language: 'en' | 'ar') =>
  [...procedure.steps.map(item => item.text[language]), ...procedure.notEstablished.map(item => item[language])].join('\n');

const apply = get('residence-apply');
const types = get('residence-types');
const tourist = get('tourist-stay-extension');

describe('the passport offices in the three residence guides', () => {
  it('are listed in all three, Hurghada included, in the same words', () => {
    for (const guide of [apply, types, tourist]) {
      expect(step(guide, 'offices').text.en, guide.id).toContain('Hurghada');
      expect(step(guide, 'offices').text.ar, guide.id).toContain('الغردقة');
    }
    expect(step(apply, 'offices').text).toEqual(step(types, 'offices').text);
    expect(step(apply, 'offices').text).toEqual(step(tourist, 'offices').text);
  });

  it('are no longer called missing in the application guide, and its source for them is listed', () => {
    expect(everything(apply, 'en')).not.toMatch(/not in the app yet/i);
    expect(everything(apply, 'ar')).not.toContain('لسه مش في التطبيق');
    const sourceId = step(apply, 'offices').sourceId;
    expect(apply.sources.map(source => source.id)).toContain(sourceId);
  });
});

describe('the guide on kinds of residence', () => {
  it('opens by saying which kinds it covers and that approval is never automatic', () => {
    const first = types.steps[0];
    expect(first.id).toBe('scope');
    expect(first.text.en).toContain('does not cover');
    expect(first.text.en).toContain('approves');
    expect(first.text.ar).toContain('وافقت');
  });

  it('says a kind of residence can be given, not that it is given', () => {
    for (const id of ['temporary', 'three-year', 'five-year']) {
      expect(step(types, id).text.en, id).toContain('can be given');
      expect(step(types, id).text.en, id).not.toMatch(/ is given/);
      expect(step(types, id).text.ar, id).toContain('ممكن ياخدوها');
    }
  });

  it('says the property and deposit amounts are a least value, not a fee', () => {
    expect(step(types, 'value').text.en).toContain('not fees');
    expect(step(types, 'value').text.ar).toContain('مش رسوم');
  });

  it('says a work permit is separate, from the Ministry of Labour, and cites the Labour page for it', () => {
    const work = step(types, 'work');
    expect(work.text.en).toContain('Ministry of Labour');
    expect(work.text.en).toContain('separate');
    expect(work.text.ar).toContain('وزارة العمل');
    expect(types.sources.map(source => source.id)).toContain(work.sourceId);
    expect(work.sourceId).toMatch(/^labour-foreign-work-permit-/);
  });

  it('limits a return visa to a year or the rest of the residence, whichever is shorter', () => {
    expect(step(types, 'travel').text.en).toContain('at most a year or the rest of your residence, whichever is shorter');
    expect(step(types, 'travel').text.ar).toContain('لحد سنة أو مدة الإقامة، أيهما أقل');
  });
});

describe('the guide on staying longer as a visitor', () => {
  it('says one year is the most, and not a promised length', () => {
    expect(step(tourist, 'what').text.en).toContain('the most it can be given for is one year');
    expect(step(tourist, 'what').text.en).toContain('not guaranteed');
    expect(step(tourist, 'what').text.ar).toContain('أقصى مدة');
    expect(step(tourist, 'what').text.ar).toContain('مش مضمونة');
  });
});

describe('all three guides', () => {
  it('publish no fee or processing time that no page states', () => {
    for (const guide of [apply, types, tourist]) expect(guide.fees, guide.id).toEqual([]);
  });

  it('have an Arabic text for every step that differs from the English', () => {
    for (const guide of [apply, types, tourist]) {
      for (const item of guide.steps) {
        expect(item.text.ar.length, `${guide.id}/${item.id}`).toBeGreaterThan(10);
        expect(item.text.ar, `${guide.id}/${item.id}`).not.toBe(item.text.en);
      }
    }
  });

  it('show the Abbasiya opening hours once, not in the headquarters step and again in the hours line', () => {
    for (const guide of [apply, types, tourist]) {
      // The hours line from the hours list is already one of the guide's steps.
      const lines = guide.steps.map(item => item.text);
      expect(lines.filter(text => text.en.includes('2:30')).length, `${guide.id} en`).toBe(1);
      expect(lines.filter(text => text.ar.includes('2:30')).length, `${guide.id} ar`).toBe(1);
      expect(step(guide, 'headquarters').text.en, guide.id).toContain('Phone: 0227956301');
      expect(step(guide, 'headquarters').text.ar, guide.id).toContain('0227956301');
    }
  });

  it('use no long dash', () => {
    for (const guide of [apply, types, tourist]) {
      for (const language of ['en', 'ar'] as const) expect(everything(guide, language), `${guide.id} ${language}`).not.toMatch(/[\u2013\u2014]/);
    }
  });
});
