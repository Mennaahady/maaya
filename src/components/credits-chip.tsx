'use client';

import type { Language } from '@/shared/i18n/direction';
import { creditsCopy, formatCount } from './credits-copy';

type Props = { language: Language; count: number | null; onClick: () => void };

/** The count of extra free answers in the top bar. Hidden with none, where a zero reads as if nothing can be asked. */
export function CreditsChip({ language, count, onClick }: Props) {
  if (!count) return null;
  const t = creditsCopy[language];
  return (
    <button type="button" className="credits-chip" aria-label={t.chipTitle(count)} title={t.chipTitle(count)} onClick={onClick}>
      <b aria-hidden="true">{formatCount(count, language)}</b>
      <span aria-hidden="true">{t.chipLabel(count)}</span>
    </button>
  );
}
