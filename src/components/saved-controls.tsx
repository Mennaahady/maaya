'use client';

import { useState } from 'react';
import type { Language } from '@/shared/i18n/direction';
import type { Procedure } from '@/knowledge/procedures/types';
import { questionsFor, UNRESOLVED } from '@/knowledge/rules/rules';
import { activeJourney, type Collection } from '@/features/journey/collection';
import { PILOT_SERVICES } from '@/features/offices/office-facts';
import { journeysCopy } from './journeys-copy';

type Props = {
  language: Language;
  collection: Collection;
  find: (id: string) => Procedure | null | undefined;
  /** The active service in full, or null when only a preview is here. */
  full: Procedure | null;
  /** Some step's wording differs from what was saved. */
  reworded: boolean;
  onSelect: (id: string) => void;
  onSeen: () => void;
  onTailor: () => void;
  onRemove: () => void;
  onOffices: () => void;
};

/** Above the steps: which checklist, what needs a second look, and what can be done with it. */
export function SavedControls({ language, collection, find, full, reworded, onSelect, onSeen, onTailor, onRemove, onOffices }: Props) {
  const t = journeysCopy[language];
  const [asking, setAsking] = useState<string | null>(null);
  const active = activeJourney(collection);
  if (!active) return null;
  const unresolved = UNRESOLVED[active.procedureId] ?? [];
  const review = active.review ? t.migrated : reworded ? t.wording : null;
  return (
    <div className="saved-controls">
      {collection.journeys.length > 1 && (
        <div className="actions" role="group" aria-label={t.mine}>
          {collection.journeys.map(journey => (
            <button key={journey.id} type="button" className={journey.id === active.id ? 'btn' : 'btn ghost'} aria-pressed={journey.id === active.id} onClick={() => { setAsking(null); onSelect(journey.id); }}>{find(journey.procedureId)?.title[language] ?? journey.procedureId}</button>
          ))}
        </div>
      )}
      {review && (
        <div className="notice" role="status">
          <p>{review}</p>
          <button type="button" className="link-btn" onClick={onSeen}>{t.seen}</button>
        </div>
      )}
      {asking === active.id && <p role="alert">{t.removeAsk}</p>}
      <div className="actions">
        {full && questionsFor(full.id).length > 0 && <button type="button" className="link-btn" onClick={onTailor}>{t.change}</button>}
        {(PILOT_SERVICES as readonly string[]).includes(active.procedureId) && <button type="button" className="link-btn" onClick={onOffices}>{t.offices}</button>}
        <button type="button" className="link-btn" onClick={() => { if (asking !== active.id) { setAsking(active.id); return; } setAsking(null); onRemove(); }}>{t.remove}</button>
        {asking === active.id && <button type="button" className="link-btn" onClick={() => setAsking(null)}>{t.keep}</button>}
      </div>
      {unresolved.length > 0 && (
        <details>
          <summary>{t.unresolved}</summary>
          <ul>{unresolved.map(item => <li key={item.en}>{item[language]}</li>)}</ul>
        </details>
      )}
    </div>
  );
}
