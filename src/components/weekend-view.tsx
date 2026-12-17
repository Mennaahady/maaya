import type { Language } from '@/shared/i18n/direction';
import { WEEKEND_PLANS, weekendName } from '@/features/weekend/plans';
import { Icon } from './ahwa/icons';
import type { Copy } from './home-copy';

/** The weekend plans page: one ruled row per place, each with its own link out. */
export function WeekendView({ language, t }: { language: Language; t: Copy }) {
  return (
    <div className="view weekend-view">
      <h1 id="view-title" tabIndex={-1} className="view-title">{weekendName(t)}</h1>
      <p className="weekend-intro">{t.weekendIntro}</p>
      <ul className="weekend-list">
        {WEEKEND_PLANS.map(plan => (
          <li key={plan.id}>
            <article aria-labelledby={`weekend-${plan.id}`}>
              <h2 id={`weekend-${plan.id}`}>{plan.name}</h2>
              <p className="weekend-line">{plan.line[language]}</p>
              <a className="btn" href={plan.url(language)} target="_blank" rel="noreferrer">{plan.button[language]}<Icon name="arrow" mirror /></a>
              <p className="weekend-note">{plan.note[language]}</p>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
