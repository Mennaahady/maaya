import type { Language } from '@/lib/i18n/direction';
import { Icon } from './ahwa/icons';
import type { Copy } from './home-copy';

/** Tells Morrow's own statistics that the visit came from Ma'aya. */
const TAG = 'utm_source=maaya&utm_medium=referral&utm_campaign=weekend-plans';
const morrowUrl = (language: Language) => `https://morrow-gallery.com/${language}?${TAG}`;

/** Morrow, MJOAT's own art marketplace. Not a partner and not paid for: the note under the button says whose it is. */
export function WeekendCard({ language, t }: { language: Language; t: Copy }) {
  return (
    <aside className="weekend" aria-labelledby="weekend-title">
      <h2 id="weekend-title">{t.weekendTitle}</h2>
      <p className="weekend-line">{t.weekendLine}</p>
      <a className="btn" href={morrowUrl(language)} target="_blank" rel="noreferrer">{t.weekendButton}<Icon name="arrow" mirror /></a>
      <p className="weekend-note">{t.weekendNote}</p>
    </aside>
  );
}
