import { describe, expect, it } from 'vitest';
import { draftIssues, emptyDraft, hasBlockingIssue, validateDraft, type ShareDraft } from './draft';

const NOW = new Date('2026-11-25T10:00:00Z');
const complete: ShareDraft = {
  ...emptyDraft,
  goal: 'Put the electricity in my name',
  institution: 'Electricity company branch',
  area: 'Maadi',
  month: '2026-10',
  steps: 'I went with the documents on the list and was asked for one more copy.',
  outcome: 'done',
};

describe('validateDraft', () => {
  it('requires the six core answers', () => {
    expect(Object.keys(validateDraft(emptyDraft, NOW)).sort()).toEqual(['area', 'goal', 'institution', 'month', 'outcome', 'steps']);
  });

  it('accepts a complete draft and treats optional fields as optional', () => {
    expect(validateDraft(complete, NOW)).toEqual({});
  });

  it('treats whitespace-only answers as missing', () => {
    expect(validateDraft({ ...complete, goal: '   ' }, NOW)).toEqual({ goal: 'required' });
  });

  it('rejects a month in the future or in the wrong shape', () => {
    expect(validateDraft({ ...complete, month: '2027-01' }, NOW)).toEqual({ month: 'invalid-month' });
    expect(validateDraft({ ...complete, month: '2026-13' }, NOW)).toEqual({ month: 'invalid-month' });
    expect(validateDraft({ ...complete, month: '2026-11' }, NOW)).toEqual({});
  });
});

describe('validateDraft cost', () => {
  it('treats the cost as optional', () => {
    expect(validateDraft({ ...complete, cost: '' }, NOW)).toEqual({});
    expect(validateDraft({ ...complete, cost: '   ' }, NOW)).toEqual({});
  });

  it('accepts a normal amount, with separators or Arabic digits', () => {
    for (const cost of ['150', '1,250', '99.5', '١٥٠']) expect(validateDraft({ ...complete, cost }, NOW)).toEqual({});
  });

  it('rejects zero, negatives, text and absurd amounts', () => {
    for (const cost of ['0', '-5', 'a lot', '5000000']) expect(validateDraft({ ...complete, cost }, NOW)).toEqual({ cost: 'invalid-cost' });
  });
});

describe('draftIssues', () => {
  it('checks every free-text field, including the optional ones', () => {
    const issues = draftIssues({ ...complete, advice: 'call 01012345678', unexpected: 'he took a bribe' });
    expect(issues.map(i => `${i.field}:${i.kind}`).sort()).toEqual(['advice:phone', 'unexpected:allegation']);
    expect(hasBlockingIssue(issues)).toBe(true);
  });

  it('does not block on hold-only issues', () => {
    expect(hasBlockingIssue(draftIssues({ ...complete, unexpected: 'he took a bribe' }))).toBe(false);
  });

  it('is clean for a normal story', () => {
    expect(draftIssues(complete)).toEqual([]);
  });
});
