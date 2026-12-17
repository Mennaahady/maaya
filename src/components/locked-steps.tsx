import type { Language } from '@/shared/i18n/direction';
import { priceLabel } from '@/features/plus/passes';
import { lockCopy } from './lock-copy';
import type { FullState } from './use-full-procedure';

type Props = {
  language: Language; count: number; state: FullState; signedIn: boolean; onPlus?: () => void; onRetry: () => void;
  hasFees: boolean;
  /** The sentence to show when the steps are overdue for review: nothing is sold or retried then. */
  stale: string | null;
};

/** What stands where the locked steps would be: the way to Plus, or, for someone who may have it, the way to try again. */
export function LockedSteps({ language, count, state, signedIn, onPlus, onRetry, hasFees, stale }: Props) {
  const t = lockCopy[language];
  if (stale) return <p className="notice">{stale}</p>;
  if (state === 'loading') return <p className="hint" role="status">{t.loading}</p>;
  if (state === 'failed') {
    return (
      <div className="notice fix" role="alert">
        <p>{t.failed}</p>
        <button type="button" className="btn ghost" onClick={onRetry}>{t.retry}</button>
      </div>
    );
  }
  const number = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en').format(count);
  return (
    <div className="notice">
      <p>{(hasFees ? t.locked : t.lockedNoFees).replace('{n}', number).replace('{month}', priceLabel('month', language))}</p>
      {onPlus && <button type="button" className="btn" onClick={onPlus}>{signedIn ? t.get : t.signIn}</button>}
    </div>
  );
}
