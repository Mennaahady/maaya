import { TRUSTED_NOTICES } from '@/knowledge/sources/allowlist';
import type { Audience } from '@/features/audience/audience';
import { searchProcedures } from '@/features/search/search';
import type { Answers, Evaluation, Procedure } from './types';

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Decide what the user may be shown for a procedure. It fails closed: out of scope, stale sources
 * and unknown procedures never produce steps. `now` is injectable so freshness is testable.
 */
export function evaluate(procedure: Procedure | null, answers: Answers, now: Date = new Date(), audience: Audience | null = null): Evaluation {
  if (!procedure) return { status: 'not-covered' };

  // Someone who said they are not covered by the sources is told so before any question or step.
  if (audience && !procedure.audiences.includes(audience)) return { status: 'other-audience', procedure, audience, sources: procedure.sources };

  const unmet = procedure.questions.filter(question => answers[question.id] !== true);
  if (unmet.length > 0) return { status: 'out-of-scope', procedure, unmet, sources: procedure.sources };

  const today = isoDay(now);
  const used = new Set(procedure.steps.map(step => step.sourceId));
  const staleSources = procedure.sources.filter(source => used.has(source.id) && source.reviewBy < today);
  if (staleSources.length > 0) return { status: 'stale', procedure, staleSources, sources: procedure.sources };

  return { status: 'supported', procedure, steps: procedure.steps, sources: procedure.sources };
}

/** The procedures that fit what the user typed, best first. See `searchProcedures`: it compares ideas, not just spellings. */
export function matchProcedures(catalog: Procedure[], text: string, language: 'en' | 'ar'): Procedure[] {
  if (!text.trim()) return [];
  return searchProcedures(catalog, text, language).map(hit => hit.procedure);
}

const ISO_DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Problems that make a catalog unsafe to ship. An empty list means every claim has a source, dates and an owner. */
export function validateCatalog(catalog: Procedure[]): string[] {
  const problems: string[] = [];
  const procedureIds = new Set<string>();

  for (const procedure of catalog) {
    const where = `procedure ${procedure.id}`;
    if (procedureIds.has(procedure.id)) problems.push(`${where}: duplicate id`);
    procedureIds.add(procedure.id);
    if (!procedure.title.en || !procedure.title.ar) problems.push(`${where}: title needs English and Arabic`);
    if (procedure.steps.length === 0) problems.push(`${where}: has no steps`);
    if (procedure.sources.length === 0) problems.push(`${where}: has no sources`);
    if (procedure.audiences.length === 0) problems.push(`${where}: needs at least one audience`);

    const sourceIds = new Set<string>();
    for (const source of procedure.sources) {
      const label = `${where}, source ${source.id}`;
      if (sourceIds.has(source.id)) problems.push(`${label}: duplicate id`);
      sourceIds.add(source.id);
      for (const field of ['checkedAt', 'reviewBy'] as const) {
        if (!ISO_DAY.test(source[field])) problems.push(`${label}: ${field} is not an ISO date`);
      }
      if (source.publishedDate !== null && !ISO_DAY.test(source.publishedDate)) problems.push(`${label}: publishedDate must be an ISO date or null`);
      if (ISO_DAY.test(source.checkedAt) && ISO_DAY.test(source.reviewBy) && source.reviewBy < source.checkedAt) problems.push(`${label}: reviewBy is before checkedAt`);
      if (!source.owner.trim()) problems.push(`${label}: needs an owner`);
      if (!source.url.startsWith('https://') && !TRUSTED_NOTICES.includes(source.url)) problems.push(`${label}: url must be https`);
      if (!source.scope.en || !source.scope.ar) problems.push(`${label}: scope needs English and Arabic`);
    }

    const stepIds = new Set<string>();
    for (const step of procedure.steps) {
      if (stepIds.has(step.id)) problems.push(`${where}, step ${step.id}: duplicate id`);
      stepIds.add(step.id);
      if (!sourceIds.has(step.sourceId)) problems.push(`${where}, step ${step.id}: unknown source ${step.sourceId}`);
      if (!step.text.en || !step.text.ar) problems.push(`${where}, step ${step.id}: needs English and Arabic text`);
    }

    const feeIds = new Set<string>();
    for (const fee of procedure.fees) {
      if (feeIds.has(fee.id)) problems.push(`${where}, fee ${fee.id}: duplicate id`);
      feeIds.add(fee.id);
      if (!sourceIds.has(fee.sourceId)) problems.push(`${where}, fee ${fee.id}: unknown source ${fee.sourceId}`);
      if (!Number.isFinite(fee.amountEgp) || fee.amountEgp <= 0) problems.push(`${where}, fee ${fee.id}: amount must be above 0`);
      if (!fee.label.en || !fee.label.ar) problems.push(`${where}, fee ${fee.id}: needs English and Arabic label`);
    }
  }
  return problems;
}
