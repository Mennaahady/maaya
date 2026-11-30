'use client';

import { useId } from 'react';
import type { Language } from '@/lib/i18n/direction';
import { noteIssues, NOTE_MAX, type CheckIn } from '@/lib/checkins/checkin';
import type { Copy } from './home-copy';
import { shareCopy } from './share-copy';

type Props = {
  language: Language;
  t: Copy;
  stepId: string;
  checkIn: CheckIn | undefined;
  onChange: (next: CheckIn) => void;
};

/** Two taps to say how a step went. "Different" adds an optional note, checked for sensitive details. */
export function StepCheckIn({ language, t, stepId, checkIn, onChange }: Props) {
  const uid = useId();
  const issues = checkIn?.stance === 'different' ? noteIssues(checkIn.note) : [];
  const pick = (stance: CheckIn['stance']) => onChange({ stepId, stance, note: checkIn?.note ?? '', at: new Date().toISOString() });

  return (
    <fieldset className="checkin">
      <legend>{t.checkinTitle}</legend>
      <div className="toggle-pair">
        <button type="button" className="toggle" aria-pressed={checkIn?.stance === 'same'} onClick={() => pick('same')}>{t.checkinSame}</button>
        <button type="button" className="toggle" aria-pressed={checkIn?.stance === 'different'} onClick={() => pick('different')}>{t.checkinDiff}</button>
      </div>
      {checkIn?.stance === 'different' && (
        <div className="field">
          <label htmlFor={`${uid}-note`}>{t.checkinNote} <span className="opt">{shareCopy[language].optional}</span></label>
          <p className="hint" id={`${uid}-hint`}>{t.checkinHint}</p>
          <textarea
            id={`${uid}-note`}
            rows={3}
            maxLength={NOTE_MAX}
            aria-describedby={issues.length ? `${uid}-hint ${uid}-issue` : `${uid}-hint`}
            value={checkIn.note}
            onChange={e => onChange({ ...checkIn, note: e.target.value, at: new Date().toISOString() })}
          />
          {issues.length > 0 && <p className="issue-line" id={`${uid}-issue`}>{issues.map(issue => shareCopy[language].issue[issue.kind]).join(' ')}</p>}
        </div>
      )}
      {checkIn && <p className="muted small">{t.checkinSaved}</p>}
    </fieldset>
  );
}
