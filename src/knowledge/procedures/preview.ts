import { features } from '@/features/search/search';
import type { Language } from '@/shared/i18n/direction';
import type { Procedure } from './types';

/** Help that is never put behind payment. */
export const FREE_SERVICE_IDS: readonly string[] = ['help-numbers', 'domestic-violence-help', 'harassment-help', 'charity-resala', 'charity-cure-bank', 'charity-magdi-yacoub', 'charity-resala-donate'];

/**
 * What someone without Plus may have of a service on the website: enough to know it is the right one. Step ids and
 * their number stay, so a saved journey still fits. Later step text, fees and source notes are taken out, so they
 * are never sent to the browser.
 */
export function previewProcedure(procedure: Procedure): Procedure {
  if (procedure.locked || FREE_SERVICE_IDS.includes(procedure.id)) return procedure;
  const words = (language: Language) => [...features(procedure.steps.map(step => step.text[language]).join(' . '), language)].sort();
  return {
    ...procedure,
    locked: true,
    ...(procedure.fees.length > 0 ? { hasFees: true as const } : {}),
    searchFeatures: { en: words('en'), ar: words('ar') },
    steps: procedure.steps.map((step, index) => (index === 0 ? step : { id: step.id, sourceId: step.sourceId, locked: true, text: { en: '', ar: '' } })),
    fees: [],
    notEstablished: [],
    sources: procedure.sources.map(source => ({ ...source, scope: { en: '', ar: '' } })),
  };
}
