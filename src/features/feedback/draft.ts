import type { Language } from '@/shared/i18n/direction';

/** Where a tester's feedback goes. Shown beside the form too, so it can be copied when no mail app opens. */
export const FEEDBACK_EMAIL = 'support@maayaapp.com';

export type Found = 'yes' | 'partly' | 'no';
export type Answers = { goal: string; found: Found | null; missing: string };

/** The most a mail link is asked to carry. The form stops typing at the same numbers. */
export const GOAL_MAX = 200;
export const MISSING_MAX = 500;

const WORDS = {
  en: {
    subject: 'Ma’aya feedback',
    goal: 'What were you trying to do?',
    found: 'Did you find your next step?',
    values: { yes: 'Yes', partly: 'Partly', no: 'No' },
    missing: 'What was missing or confusing?',
    warning: 'Please do not add ID numbers, documents or other personal details.',
  },
  ar: {
    subject: 'ملاحظات على معايا',
    goal: 'كنت بتحاول تعمل إيه؟',
    found: 'لقيت خطوتك الجاية؟',
    values: { yes: 'أيوه', partly: 'جزئيًا', no: 'لأ' },
    missing: 'إيه اللي كان ناقص أو لخبطك؟',
    warning: 'من فضلك ماتكتبش أرقام هوية أو مستندات أو أي بيانات شخصية.',
  },
} as const;

/** The required answers still empty, in the order the form asks them. */
export function missingFields(answers: Answers): ('goal' | 'found')[] {
  const missing: ('goal' | 'found')[] = [];
  if (!answers.goal.trim()) missing.push('goal');
  if (!answers.found) missing.push('found');
  return missing;
}

/**
 * The draft email for a tester's three answers. It is only a draft: the person's own mail app opens with it and
 * nothing is sent until they send it from there.
 */
export function feedbackDraft(answers: Answers, language: Language): { subject: string; body: string; href: string } {
  const w = WORDS[language];
  const goal = answers.goal.trim().slice(0, GOAL_MAX);
  const missing = answers.missing.trim().slice(0, MISSING_MAX);
  const parts = [`${w.goal}\n${goal}`, `${w.found}\n${answers.found ? w.values[answers.found] : ''}`];
  if (missing) parts.push(`${w.missing}\n${missing}`);
  parts.push(w.warning);
  const body = parts.join('\n\n');
  const href = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(w.subject)}&body=${encodeURIComponent(body)}`;
  return { subject: w.subject, body, href };
}
