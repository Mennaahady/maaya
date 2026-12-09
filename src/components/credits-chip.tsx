'use client';

import type { Language } from '@/lib/i18n/direction';
import { creditsCopy, formatCount } from './credits-copy';

type Props = { language: Language; count: number | null; onClick: () => void };

/** The count of extra AI questions in the top bar. With none it asks for a story. Hidden until the count is known. */
export function CreditsChip({ language, count, onClick }: Props) {
  if (count === null) return null;
  const t = creditsCopy[language];
  return (
    <button type="button" className="credits-chip" aria-label={t.chipTitle(count)} title={t.chipTitle(count)} onClick={onClick}>
      <b aria-hidden="true">{formatCount(count, language)}</b>
      <span aria-hidden="true">{count === 0 ? t.chipAdd : t.chipLabel}</span>
    </button>
  );
}
