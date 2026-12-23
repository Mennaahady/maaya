import { describe, expect, it } from 'vitest';
import { FEEDBACK_EMAIL, feedbackDraft, missingFields } from './draft';

const answers = { goal: 'Renew my residence', found: 'partly' as const, missing: 'I did not know which office' };

describe('the feedback email draft', () => {
  it('is addressed to the support address, with the three questions and the answers', () => {
    const draft = feedbackDraft(answers, 'en');
    expect(FEEDBACK_EMAIL).toBe('support@maayaapp.com');
    expect(draft.href.startsWith(`mailto:${FEEDBACK_EMAIL}?`)).toBe(true);
    expect(draft.subject).toBe('Ma’aya feedback');
    expect(draft.body).toContain('What were you trying to do?');
    expect(draft.body).toContain('Renew my residence');
    expect(draft.body).toContain('Did you find your next step?');
    expect(draft.body).toContain('Partly');
    expect(draft.body).toContain('What was missing or confusing?');
    expect(draft.body).toContain('I did not know which office');
  });

  it('survives the trip through a mailto link, in Arabic too', () => {
    const draft = feedbackDraft({ goal: 'أجدد الإقامة & أحجز ميعاد?', found: 'no', missing: '' }, 'ar');
    const query = new URLSearchParams(draft.href.slice(draft.href.indexOf('?') + 1));
    expect(query.get('subject')).toBe(draft.subject);
    expect(query.get('body')).toBe(draft.body);
    expect(draft.body).toContain('أجدد الإقامة & أحجز ميعاد?');
    expect(draft.body).toContain('لأ');
  });

  it('leaves out the optional answer when it is empty, and warns against personal details', () => {
    const draft = feedbackDraft({ ...answers, missing: '   ' }, 'en');
    expect(draft.body).not.toContain('What was missing or confusing?');
    expect(draft.body).toMatch(/ID numbers/);
  });

  it('keeps long answers short enough for a mail link', () => {
    const draft = feedbackDraft({ goal: 'a'.repeat(5000), found: 'yes', missing: 'b'.repeat(5000) }, 'en');
    expect(draft.href.length).toBeLessThan(3000);
  });

  it('says which required answers are missing, so the form can ask for them', () => {
    expect(missingFields({ goal: '  ', found: null, missing: '' })).toEqual(['goal', 'found']);
    expect(missingFields({ goal: 'x', found: 'yes', missing: '' })).toEqual([]);
  });
});
