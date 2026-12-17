import { catalog } from '@/knowledge/procedures/catalog';
import { evaluate } from '@/knowledge/procedures/evaluate';
import type { Procedure, Step } from '@/knowledge/procedures/types';

/**
 * The procedures that cover a visitor or a foreign resident: the pages worth finding from a search engine
 * for someone who is new to Egypt. Procedures only for Egyptians are not public pages.
 */
export const guideProcedures = (procedures: Procedure[] = catalog): Procedure[] => procedures.filter(procedure => procedure.audiences.some(audience => audience !== 'egyptian'));

export const findGuide = (id: string): Procedure | null => guideProcedures().find(procedure => procedure.id === id) ?? null;

export type GuideState = { kind: 'steps'; steps: Step[] } | { kind: 'stale'; checkedAt: string };

/**
 * A public page cannot ask the questions the app asks, so it states them above the steps instead. What it may
 * show is still decided by `evaluate`: a source past its review day withholds the steps.
 */
export function guideState(procedure: Procedure, now: Date): GuideState {
  const answers = Object.fromEntries(procedure.questions.map(question => [question.id, true]));
  const result = evaluate(procedure, answers, now);
  if (result.status === 'supported') return { kind: 'steps', steps: result.steps };
  const stale = result.status === 'stale' ? result.staleSources : procedure.sources;
  return { kind: 'stale', checkedAt: stale.map(source => source.checkedAt).sort()[0] };
}

/** The pages for the sitemap: the index, and each guide that has steps to show today, then the same in Arabic. */
export function guidePaths(now: Date): string[] {
  const english = ['/guides', ...guideProcedures().filter(procedure => guideState(procedure, now).kind === 'steps').map(procedure => `/guides/${procedure.id}`)];
  return [...english, ...english.map(path => `/ar${path}`)];
}
