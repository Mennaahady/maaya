import { describe, expect, it } from 'vitest';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { previewProcedure } from '@/knowledge/procedures/preview';
import { PILOT_SERVICES } from '@/features/offices/office-facts';
import { planSteps, questionsFor, RULES, stepOf, type Answers } from './rules';

const NOW = new Date('2026-12-17T10:00:00Z');
const plan = (id: string, answers: Answers, now = NOW) => planSteps(findProcedure(id)!, answers, findProcedure, now);
const refs = (id: string, answers: Answers) => plan(id, answers).steps.map(step => `${step.ref}:${step.status}`);

describe('the rules themselves', () => {
  it('have unique ids, point at real steps and ask a question that exists, in both languages', () => {
    expect(new Set(RULES.map(rule => rule.id)).size).toBe(RULES.length);
    for (const rule of RULES) {
      expect(stepOf(rule.ref, rule.serviceId, findProcedure), rule.id).toBeTruthy();
      const question = questionsFor(rule.serviceId).find(item => item.id === rule.question)!;
      for (const text of [question.ask, question.why]) { expect(text.en).toBeTruthy(); expect(text.ar).toBeTruthy(); }
    }
    for (const id of PILOT_SERVICES) expect(questionsFor(id).length).toBeGreaterThan(0);
  });

  it('never ask about nationality, which changes no pilot step', () => {
    expect(JSON.stringify(PILOT_SERVICES.map(questionsFor))).not.toMatch(/nationality|جنسيتك/i);
  });
});

describe('each pilot rule: yes, no, not sure and expired', () => {
  for (const rule of RULES) {
    it(rule.id, () => {
      const own = !rule.ref.includes('/');
      expect(refs(rule.serviceId, { [rule.question]: 'yes' })).toContain(`${rule.ref}:required`);
      expect(refs(rule.serviceId, { [rule.question]: 'no' }).join()).not.toContain(`${rule.ref}:`);
      const unsure = plan(rule.serviceId, { [rule.question]: 'unknown' });
      if (own) expect(unsure.steps).toContainEqual(expect.objectContaining({ ref: rule.ref, status: 'check' }));
      else {
        expect(unsure.steps.map(step => step.ref)).not.toContain(rule.ref);
        expect(unsure.toConfirm.map(item => item.ref)).toContain(rule.ref);
      }
      if (!own) {
        const late = plan(rule.serviceId, { [rule.question]: 'yes' }, new Date('2028-01-01T00:00:00Z'));
        expect(late.steps.map(step => step.ref)).not.toContain(rule.ref);
        expect(late.toConfirm.map(item => item.ref)).toContain(rule.ref);
      }
    });
  }

  it('treats an unanswered question as not sure', () => {
    expect(refs('passport-new', {})).toEqual(refs('passport-new', { student: 'unknown', military: 'unknown' }));
  });

  it('keeps the catalog order and places added steps where they belong', () => {
    const list = plan('residence-apply', { property: 'yes', newborn: 'no', travel: 'no' }).steps.map(step => step.ref);
    expect(list.indexOf('residence-types/property-money')).toBe(list.indexOf('transfer') + 1);
    expect(plan('passport-new', { student: 'yes', military: 'yes' }).steps.map(step => step.ref)).toEqual(findProcedure('passport-new')!.steps.map(step => step.id));
  });

  it('adds nothing to a website preview, whose later steps are not there to choose from', () => {
    const preview = previewProcedure(findProcedure('residence-apply')!);
    const result = planSteps(preview, { property: 'yes' }, findProcedure, NOW);
    expect(result.steps.map(step => step.ref)).toEqual(preview.steps.map(step => step.id));
  });

  it('plans a service with no rules as its own steps', () => {
    const other = findProcedure('national-id-renew')!;
    expect(planSteps(other, {}, findProcedure, NOW).steps).toEqual(other.steps.map(step => ({ ref: step.id, status: 'required' })));
  });
});
