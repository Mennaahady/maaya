import type { Language } from '@/lib/i18n/direction';
import { priceLabel } from '@/lib/plus/passes';
import { lockCopy } from './lock-copy';
import type { FullState } from './use-full-procedure';

type Props = { language: Language; count: number; state: FullState; signedIn: boolean; onPlus?: () => void; onRetry: () => void };

/** What stands where the locked steps would be: the way to Plus, or, for someone who may have it, the way to try again. */
export function LockedSteps({ language, count, state, signedIn, onPlus, onRetry }: Props) {
  const t = lockCopy[language];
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
      <p>{t.locked.replace('{n}', number).replace('{month}', priceLabel('month', language))}</p>
      {onPlus && <button type="button" className="btn" onClick={onPlus}>{signedIn ? t.get : t.signIn}</button>}
    </div>
  );
}
