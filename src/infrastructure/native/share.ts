import type { Procedure } from '@/knowledge/procedures/types';
import { isNative } from './platform';

type Language = 'en' | 'ar';

const FOOTER = { en: 'From Ma’aya, an independent guide. Not an official source. Check before you act.', ar: 'من معايا، دليل مستقل. مش مصدر رسمي. اتأكد قبل ما تتصرف.' };
const CHECKED = { en: 'Last checked', ar: 'آخر مراجعة' };
const TITLE = { en: 'Steps from Ma’aya', ar: 'خطوات من معايا' };

/**
 * What gets shared for a procedure: its title, the checked steps and the date we checked them, with no
 * link out. Only reviewed content, never anything a person typed.
 */
export function procedureShareText(procedure: Procedure, language: Language): string {
  const source = procedure.sources[0];
  // On the locked website only the steps on the screen are passed on.
  const steps = procedure.steps.filter(step => !step.locked).map((step, index) => `${index + 1}. ${step.text[language]}`);
  return [
    procedure.title[language],
    '',
    ...steps,
    '',
    `${CHECKED[language]} ${source.checkedAt}`,
    '',
    FOOTER[language],
  ].join('\n');
}

export type ShareResult = 'shared' | 'cancelled' | 'unsupported' | 'failed';

/** Share with the phone's own share sheet in the app, or the browser's where it has one. */
export async function shareProcedure(procedure: Procedure, language: Language): Promise<ShareResult> {
  const title = TITLE[language];
  const text = procedureShareText(procedure, language);
  try {
    if (isNative()) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ title, text, dialogTitle: title });
      return 'shared';
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text });
      return 'shared';
    }
    return 'unsupported';
  } catch (error) {
    // Closing the share sheet is not a failure.
    const message = String((error as Error)?.message ?? error);
    return /cancel|abort/i.test(message) || (error as Error)?.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}
