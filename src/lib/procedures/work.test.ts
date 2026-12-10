// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { catalog, findProcedure } from './catalog';
import { evaluate, matchProcedures, validateCatalog } from './evaluate';

const ids = (question: string, language: 'en' | 'ar') => matchProcedures(catalog, question, language).map(procedure => procedure.id);

describe('papers for a new job', () => {
  it('adds the work registration certificate and form 6 with sources that pass the catalog checks', () => {
    expect(validateCatalog(catalog)).toEqual([]);
    for (const id of ['employment-registration', 'social-insurance-end-notice']) {
      const procedure = findProcedure(id)!;
      expect(procedure.category).toBe('work');
      const answers = Object.fromEntries(procedure.questions.map(question => [question.id, true]));
      expect(evaluate(procedure, answers, new Date('2026-12-08T00:00:00Z'), 'egyptian').status).toBe('supported');
    }
  });

  it('answers the way people ask for them', () => {
    expect(ids('أطلع كعب العمل', 'ar')).toContain('employment-registration');
    expect(ids('استمارة 6 من الشغل القديم', 'ar')).toContain('social-insurance-end-notice');
    for (const [question, language] of [['ورق التعيين', 'ar'], ['مسوغات التعيين', 'ar'], ['papers for a new job', 'en']] as const) {
      expect(ids(question, language), question).toEqual(expect.arrayContaining(['employment-registration', 'social-insurance-end-notice', 'criminal-record-certificate']));
    }
  });

  it('gathers the papers a new hire needs, however they ask', () => {
    const procedure = findProcedure('new-job-insurance')!;
    expect(procedure.category).toBe('work');
    expect(evaluate(procedure, {}, new Date('2026-12-10T00:00:00Z'), 'egyptian').status).toBe('supported');
    const questions: [string, 'en' | 'ar'][] = [
      ['what does a new hire need', 'en'],
      ['I just got a new job, what papers do I need', 'en'],
      ['my company asked me for papers', 'en'],
      ['اتعينت في شركة جديدة محتاج ورق ايه', 'ar'],
      ['استلمت شغل جديد', 'ar'],
      ['الشركة طالبة مني ورق', 'ar'],
      ['ورق التعيين', 'ar'],
    ];
    for (const [question, language] of questions) expect(ids(question, language), question).toEqual(expect.arrayContaining(['criminal-record-certificate', 'employment-registration', 'social-insurance-end-notice', 'new-job-insurance']));
    expect(ids('starting a new job in Egypt as a foreigner', 'en')[0]).toBe('foreigner-work-permit');
    expect(ids('نموذج 111', 'ar')[0]).toBe('medical-form-111');
    expect(ids('ورق التعيين', 'ar')).toContain('medical-form-111');
    for (const [question, language] of [['where do I get form 111', 'en'], ['منين اجيب استمارة 111', 'ar'], ['الكشف الطبي للشغل الجديد بكام', 'ar'], ['medical exam for a new job', 'en']] as const) {
      expect(ids(question, language)[0], question).toBe('medical-form-111');
    }
    expect(findProcedure('medical-form-111')!.fees.map(fee => fee.amountEgp)).toEqual([50]);
    expect(ids('I need a job', 'en')).toEqual([]);
  });

  it('says nothing about the 111 medical form until a page that establishes it has been read', () => {
    for (const id of ['employment-registration', 'social-insurance-end-notice']) {
      expect(JSON.stringify(findProcedure(id)!.steps)).not.toMatch(/111/);
    }
  });
});
