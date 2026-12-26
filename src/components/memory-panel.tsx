'use client';

import { useState } from 'react';
import type { Language } from '@/shared/i18n/direction';
import type { Procedure } from '@/knowledge/procedures/types';
import type { SavedJourney } from '@/features/journey/collection';
import type { ExpiryItem } from '@/features/reminders/expiry';
import { expiryCopy } from './expiry-copy';
import { memoryCopy } from './memory-copy';

type Props = {
  language: Language;
  journeys: SavedJourney[];
  dates: ExpiryItem[];
  audienceName: string | null;
  find: (id: string) => Procedure | null | undefined;
  /** The signed-in account, to offer keeping a guest checklist with it. */
  account: string | null;
  share: boolean;
  consented: boolean;
  onShare: (on: boolean) => void;
  onWithdraw: () => void;
  onForgetJourney: (id: string) => void;
  onForgetDate: (id: string) => void;
  onForgetAudience: () => void;
  onClaim: (id: string) => void;
  onClear: () => void;
};

/** Everything saved, in one place, with a way to correct or remove each thing. */
export function MemoryPanel({ language, journeys, dates, audienceName, find, account, share, consented, onShare, onWithdraw, onForgetJourney, onForgetDate, onForgetAudience, onClaim, onClear }: Props) {
  const t = memoryCopy[language];
  const [asking, setAsking] = useState<string | null>(null);
  const numbers = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en');
  const day = (value: string) => new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  // A first press asks, a second one does it.
  const confirm = (key: string, label: string, question: string, run: () => void) => (
    <>
      {asking === key && <p role="alert">{question}</p>}
      <button type="button" className="link-btn" onClick={() => { if (asking !== key) { setAsking(key); return; } setAsking(null); run(); }}>{label}</button>
      {asking === key && <button type="button" className="link-btn" onClick={() => setAsking(null)}>{t.keep}</button>}
    </>
  );
  const empty = journeys.length === 0 && dates.length === 0 && !audienceName;

  return (
    <details className="memory">
      <summary>{t.title}</summary>
      <p className="hint">{t.shared}</p>
      {empty && <p className="muted">{t.nothing}</p>}
      {journeys.length > 0 && <h3>{t.checklists}</h3>}
      {journeys.map(journey => (
        <div key={journey.id} className="office-note">
          <p><b>{find(journey.procedureId)?.title[language] ?? journey.procedureId}</b> · {t.ticks.replace('{done}', numbers.format(journey.steps.filter(step => journey.done.includes(step.ref)).length)).replace('{all}', numbers.format(journey.steps.length))}</p>
          {account && journey.owner === null && <p className="hint">{t.claimNote} <button type="button" className="link-btn" onClick={() => onClaim(journey.id)}>{t.claim}</button></p>}
          {confirm(journey.id, t.forget, t.forgetAsk, () => onForgetJourney(journey.id))}
        </div>
      ))}
      {dates.length > 0 && <h3>{t.dates}</h3>}
      {dates.map(item => (
        <div key={item.id} className="office-note">
          <p>{expiryCopy[language].categories[item.category]} · {day(item.date)}</p>
          {confirm(item.id, t.forget, t.forgetAsk, () => onForgetDate(item.id))}
        </div>
      ))}
      {audienceName && <p>{t.who}: {audienceName} <button type="button" className="link-btn" onClick={onForgetAudience}>{t.forget}</button></p>}
      <label className="check-line"><input type="checkbox" checked={share} onChange={event => onShare(event.target.checked)} />{t.share}</label>
      <p className="hint">{t.shareNote}</p>
      {consented && <p>{t.consentOn} <button type="button" className="link-btn" onClick={onWithdraw}>{t.withdraw}</button></p>}
      <p className="hint">{t.sent}</p>
      {confirm('all', t.clear, t.clearAsk, onClear)}
    </details>
  );
}
