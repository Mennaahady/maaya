'use client';

import type { Language } from '@/shared/i18n/direction';
import type { Procedure } from '@/knowledge/procedures/types';
import { diffPlan, nextStep, type SavedJourney } from '@/features/journey/collection';
import { memoryCopy } from './memory-copy';
import { savedRows } from './saved-steps';

type Props = {
  language: Language;
  journeys: SavedJourney[];
  find: (id: string) => Procedure | null | undefined;
  now: Date;
  onOpen: (id: string) => void;
  onArchive: (id: string) => void;
  /** Absent when expiry reminders are off. */
  onRemind?: (id: string) => void;
};

/** On Home: one next thing to do. A changed checklist comes first; with several to choose from, the person chooses. */
export function NextStep({ language, journeys, find, now, onOpen, onArchive, onRemind }: Props) {
  const t = memoryCopy[language];
  const live = journeys.filter(journey => !journey.archived && find(journey.procedureId));
  if (live.length === 0) return null;
  const title = (journey: SavedJourney) => find(journey.procedureId)!.title[language];
  const changed = live.find(journey => journey.review || diffPlan(journey, journey.steps, find).changed.length > 0);
  const going = live.filter(journey => nextStep(journey));
  const finished = live.find(journey => !nextStep(journey) && journey.steps.length > 0);

  let body: React.ReactNode;
  if (changed) {
    body = (<><p>{t.review}</p><button type="button" className="btn" onClick={() => onOpen(changed.id)}>{title(changed)}</button></>);
  } else if (going.length > 1) {
    body = (<><p>{t.which}</p><div className="actions">{going.map(journey => <button key={journey.id} type="button" className="btn ghost" onClick={() => onOpen(journey.id)}>{title(journey)}</button>)}</div></>);
  } else if (going.length === 1) {
    const [journey] = going;
    const row = savedRows(journey, language, find, now).find(item => !item.checked);
    body = (<><p><b>{title(journey)}</b></p>{row && row.text && <p>{t.nextStep}: {row.text}</p>}<button type="button" className="btn" onClick={() => onOpen(journey.id)}>{t.open}</button></>);
  } else if (finished) {
    body = (
      <>
        <p>{t.done.replace('{service}', title(finished))}</p>
        <div className="actions">
          {onRemind && <button type="button" className="btn" onClick={() => onRemind(finished.id)}>{t.remind}</button>}
          <button type="button" className="btn ghost" onClick={() => onArchive(finished.id)}>{t.archive}</button>
        </div>
      </>
    );
  } else return null;

  return (
    <section className="next-step source" aria-label={t.nextTitle}>
      <h2>{t.nextTitle}</h2>
      {body}
    </section>
  );
}
