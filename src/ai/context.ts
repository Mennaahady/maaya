import type { Procedure } from '@/knowledge/procedures/types';
import { findIssues } from '@/features/share/redaction';

/** The most of a previous question passed on: enough to make a follow-up such as "and after that?" clear. */
export const PREVIOUS_MAX = 500;

/** Where the person is, if they saved a service's steps on their device and ticked some off. Ids only. */
export type Progress = { procedureId: string; done: string[] };

/** Reads a progress from a request body. Anything that is not one is dropped. */
export function parseProgress(value: unknown): Progress | null {
  if (!value || typeof value !== 'object') return null;
  const { procedureId, done } = value as Record<string, unknown>;
  if (typeof procedureId !== 'string' || procedureId.length > 100) return null;
  if (!Array.isArray(done) || done.length > 60 || !done.every(id => typeof id === 'string' && id.length <= 100)) return null;
  return { procedureId, done: done as string[] };
}

/**
 * What the model is told besides the question, so that it can carry on: the previous question, and the steps
 * the person marked done. Only text from the catalog and a previous question with no personal details go in.
 */
export function buildContext(input: { previous?: unknown; about?: unknown; progress?: unknown }, procedures: Procedure[]): string {
  const lines: string[] = [];
  const previous = typeof input.previous === 'string' ? input.previous.trim().slice(0, PREVIOUS_MAX) : '';
  if (previous && !findIssues({ question: previous }).some(issue => issue.severity === 'fix')) lines.push(`Their previous question was: ${previous}`);

  // The services the last answer came from, so "what do I pay?" or "tell me easier" is read about them.
  const about = (Array.isArray(input.about) ? input.about : []).slice(0, 4).flatMap(id => procedures.filter(item => item.id === id));
  if (about.length) lines.push(`That was answered from: ${about.map(item => `${item.id} (${item.title.en})`).join(', ')}. A short follow-up, such as a price question or a request for easier words, is about it: answer from it, opening it again first if you can.`);

  const progress = parseProgress(input.progress);
  const procedure = progress && procedures.find(item => item.id === progress.procedureId);
  if (progress && procedure) {
    const done = procedure.steps.filter(step => progress.done.includes(step.id));
    const next = procedure.steps.find(step => !progress.done.includes(step.id));
    lines.push(
      `They saved the steps of the service ${procedure.id} (${procedure.title.en}) and marked ${done.length} of ${procedure.steps.length} done.`
      + (done.length ? ` Done: ${done.map(step => step.text.en).join(' | ')}.` : '')
      + (next ? ` The first step not done is: ${next.text.en}` : ' Every step is marked done.')
      + ' If the question is about this service or what to do next, carry on from there.',
    );
  }
  return lines.length ? `About the person asking (not part of the question):\n${lines.join('\n')}` : '';
}
