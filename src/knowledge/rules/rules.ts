/**
 * Which documented steps apply to a person. A rule only points at a step the catalog already has, so it can add,
 * drop or flag a step but never invent one. Answers are yes, no or not sure; not sure is never read as no.
 * No rule gives a verdict on eligibility, and no question is asked unless a documented step changes with it.
 */
import type { Localized, Procedure } from '@/knowledge/procedures/types';

/** Raise when a rule changes, so saved checklists can show what is different. */
export const RULE_VERSION = 1;

export type Answer = 'yes' | 'no' | 'unknown';
export type Answers = Record<string, Answer>;

export type Question = { id: string; ask: Localized; why: Localized };
/** `ref` is a step id of the service, or `procedure/step` for a step borrowed from another. `after` places a borrowed one. */
export type Rule = { id: string; serviceId: string; question: string; ref: string; after?: string };

export type PlanStep = { ref: string; status: 'required' | 'check'; ruleId?: string };
export type Plan = { steps: PlanStep[]; toConfirm: { ref: string; ruleId: string }[] };

const q = (id: string, en: string, ar: string, whyEn: string, whyAr: string): Question => ({ id, ask: { en, ar }, why: { en: whyEn, ar: whyAr } });

const QUESTIONS: Record<string, Question[]> = {
  'passport-new': [
    q('student', 'Is the applicant a student this school year?', 'صاحب الجواز طالب السنة دي؟', 'Students take one more paper.', 'الطلبة بيجيبوا ورقة زيادة.'),
    q('military', 'Is the applicant a man aged 19 or over, born on or after 18 March 1941?', 'صاحب الجواز راجل عنده ١٩ سنة أو أكتر، ومولود من ١٨ مارس ١٩٤١ أو بعدها؟', 'The military service document is asked of them.', 'بيتطلب منهم ورقة الموقف من التجنيد.'),
  ],
  'residence-apply': [
    q('property', 'Is this residence through property bought in Egypt?', 'الإقامة دي عن طريق عقار متشري في مصر؟', 'It needs proof of where the money came from.', 'محتاجة إثبات مصدر الفلوس.'),
    q('newborn', 'Is it for a foreign baby born in Egypt?', 'الإقامة لطفل أجنبي مولود في مصر؟', 'There is a step to do at your embassy first.', 'فيه خطوة في السفارة الأول.'),
    q('travel', 'Do you expect to travel and come back while you hold it?', 'هتسافر وترجع وانت معاك الإقامة؟', 'How long you may be away has a rule.', 'مدة الغياب ليها قاعدة.'),
  ],
  'tourist-stay-extension': [
    q('return', 'Will you leave Egypt and come back during the extension?', 'هتخرج من مصر وترجع خلال فترة المد؟', 'You need a return visa before you leave.', 'محتاج تأشيرة عودة قبل ما تسافر.'),
    q('premium', 'Do you want the optional paid faster service?', 'عايز الخدمة السريعة الاختيارية بمقابل؟', 'It is a choice, not a requirement.', 'دي اختيارية مش مطلوبة.'),
  ],
};

export const RULES: Rule[] = [
  { id: 'passport.student', serviceId: 'passport-new', question: 'student', ref: 'student' },
  { id: 'passport.military', serviceId: 'passport-new', question: 'military', ref: 'military' },
  { id: 'residence.property', serviceId: 'residence-apply', question: 'property', ref: 'residence-types/property-money', after: 'transfer' },
  { id: 'residence.newborn', serviceId: 'residence-apply', question: 'newborn', ref: 'residence-types/newborn', after: 'transfer' },
  { id: 'residence.travel', serviceId: 'residence-apply', question: 'travel', ref: 'residence-types/travel', after: 'where' },
  { id: 'tourist.return', serviceId: 'tourist-stay-extension', question: 'return', ref: 'return' },
  { id: 'tourist.premium', serviceId: 'tourist-stay-extension', question: 'premium', ref: 'premium' },
];

/** What the sources read for a service do not settle. Shown with a tailored list, so silence is not read as "no". */
export const UNRESOLVED: Record<string, Localized[]> = {
  'passport-new': [{ en: 'Renewing a passport that is running out: the pages we read list the papers for a passport and do not describe renewal on its own.', ar: 'تجديد جواز قرب يخلص: الصفحات اللي قريناها بتقول ورق الجواز ومش بتوصف التجديد لوحده.' }],
  'residence-apply': [{ en: 'Whether your nationality changes any of this: the pages we read do not say.', ar: 'هل جنسيتك بتغير حاجة من ده: الصفحات اللي قريناها ما بتقولش.' }],
  'tourist-stay-extension': [{ en: 'Whether your nationality changes any of this: the pages we read do not say.', ar: 'هل جنسيتك بتغير حاجة من ده: الصفحات اللي قريناها ما بتقولش.' }],
};

export const questionsFor = (serviceId: string): Question[] => QUESTIONS[serviceId] ?? [];

type Find = (id: string) => Procedure | null | undefined;

/** The catalog step a ref points at, with its source, or null if either is gone. */
export function stepOf(ref: string, serviceId: string, find: Find) {
  const [first, second] = ref.split('/');
  const procedure = find(second ? first : serviceId);
  const step = procedure?.steps.find(item => item.id === (second ?? first));
  const source = procedure?.sources.find(item => item.id === step?.sourceId);
  return procedure && step && source ? { procedure, step, source } : null;
}

/** The ordered steps for one service and one set of answers. Pure: the same input gives the same list. */
export function planSteps(service: Procedure, answers: Answers, find: Find, now: Date): Plan {
  const rules = service.locked ? [] : RULES.filter(rule => rule.serviceId === service.id);
  const today = now.toISOString().slice(0, 10);
  const toConfirm: Plan['toConfirm'] = [];
  const steps: PlanStep[] = service.steps.flatMap((step): PlanStep[] => {
    const rule = rules.find(item => item.ref === step.id);
    if (!rule) return [{ ref: step.id, status: 'required' as const }];
    const answer = answers[rule.question] ?? 'unknown';
    return answer === 'no' ? [] : [{ ref: step.id, status: answer === 'yes' ? 'required' as const : 'check' as const, ruleId: rule.id }];
  });
  for (const rule of rules.filter(item => item.ref.includes('/'))) {
    const answer = answers[rule.question] ?? 'unknown';
    if (answer === 'no') continue;
    const found = stepOf(rule.ref, service.id, find);
    if (answer !== 'yes' || !found || found.procedure.locked || found.source.reviewBy < today) { toConfirm.push({ ref: rule.ref, ruleId: rule.id }); continue; }
    // After its anchor, and after any borrowed step already placed there.
    let at = steps.findIndex(step => step.ref === rule.after) + 1;
    if (at === 0) at = steps.length;
    while (at < steps.length && steps[at].ref.includes('/')) at += 1;
    steps.splice(at, 0, { ref: rule.ref, status: 'required', ruleId: rule.id });
  }
  return { steps, toConfirm };
}
