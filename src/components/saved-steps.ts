/** The rows of a saved checklist: the wording from the catalog, never from storage. */
import type { Language } from '@/shared/i18n/direction';
import type { Procedure } from '@/knowledge/procedures/types';
import { stepOf } from '@/knowledge/rules/rules';
import type { SavedJourney } from '@/features/journey/collection';

export type SavedRow = { ref: string; text: string; checked: boolean; /** One of the service's own steps, which can have a check-in. */ own: boolean; /** May not apply: ask the person to check. */ check: boolean; /** Set when the source is due: the text is left out. */ expired?: string };

export function savedRows(journey: SavedJourney, language: Language, find: (id: string) => Procedure | null | undefined, now: Date): SavedRow[] {
  const today = now.toISOString().slice(0, 10);
  return journey.steps.flatMap(step => {
    const found = stepOf(step.ref, journey.procedureId, find);
    if (!found || found.step.locked) return [];
    const expired = found.source.reviewBy < today;
    return [{ ref: step.ref, text: expired ? '' : found.step.text[language], checked: journey.done.includes(step.ref), own: !step.ref.includes('/'), check: step.status === 'check', ...(expired ? { expired: found.source.publisher[language] } : {}) }];
  });
}
