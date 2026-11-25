import { findIssues, type Issue } from './redaction';

export type Outcome = 'done' | 'partly' | 'open' | 'gave-up' | '';
export type DisplayChoice = 'anonymous' | 'first-name';

export type ShareDraft = {
  goal: string;
  institution: string;
  area: string;
  month: string; // YYYY-MM
  steps: string;
  requirements: string;
  unexpected: string;
  outcome: Outcome;
  advice: string;
  display: DisplayChoice;
  firstName: string;
};

export const emptyDraft: ShareDraft = {
  goal: '', institution: '', area: '', month: '', steps: '', requirements: '', unexpected: '', outcome: '', advice: '', display: 'anonymous', firstName: '',
};

export type RequiredField = 'goal' | 'institution' | 'area' | 'month' | 'steps' | 'outcome';
export type FieldProblem = 'required' | 'invalid-month';

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** `now` is injectable so tests do not depend on the clock. */
export function validateDraft(draft: ShareDraft, now: Date = new Date()): Partial<Record<RequiredField, FieldProblem>> {
  const problems: Partial<Record<RequiredField, FieldProblem>> = {};
  const required: RequiredField[] = ['goal', 'institution', 'area', 'steps', 'outcome'];
  for (const field of required) if (!draft[field].trim()) problems[field] = 'required';

  if (!draft.month) problems.month = 'required';
  else {
    const match = MONTH.exec(draft.month);
    const current = now.getUTCFullYear() * 12 + now.getUTCMonth();
    if (!match || Number(match[1]) * 12 + (Number(match[2]) - 1) > current) problems.month = 'invalid-month';
  }
  return problems;
}

const TEXT_FIELDS = ['goal', 'institution', 'area', 'steps', 'requirements', 'unexpected', 'advice', 'firstName'] as const;

export function draftIssues(draft: ShareDraft): Issue[] {
  const fields: Record<string, string> = {};
  for (const key of TEXT_FIELDS) fields[key] = draft[key];
  return findIssues(fields);
}

export const hasBlockingIssue = (issues: Issue[]) => issues.some(issue => issue.severity === 'fix');
