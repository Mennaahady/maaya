'use client';

import { useId, useState } from 'react';
import type { Language } from '@/shared/i18n/direction';
import { noteIssues, NOTE_MAX, type CheckIn } from '@/features/checkins/checkin';
import { parseAmount } from '@/features/costs/costs';
import type { Copy } from './home-copy';
import { shareCopy } from './share-copy';
import { inviteCopy } from './invite-copy';

type Props = {
  language: Language;
  t: Copy;
  stepId: string;
  checkIn: CheckIn | undefined;
  onChange: (next: CheckIn) => void;
  /** With a backend, says whether this counts toward what people say. Replaces the on-this-device note. */
  syncNote?: string;
  /** Signed in, but this check-in was written before (as a guest, or by another account). It stays here until "Send it". */
  draft?: boolean;
  onSend?: () => void;
};

/** Two taps to say how a step went. "Different" adds an optional note, checked for sensitive details. */
export function StepCheckIn({ language, t, stepId, checkIn, onChange, syncNote, draft, onSend }: Props) {
  const uid = useId();
  const [costText, setCostText] = useState(checkIn?.cost !== undefined ? String(checkIn.cost) : '');
  const costInvalid = costText.trim() !== '' && parseAmount(costText) === null;
  const issues = checkIn?.stance === 'different' ? noteIssues(checkIn.note) : [];
  const pick = (stance: CheckIn['stance']) => onChange({ stepId, stance, note: checkIn?.note ?? '', at: new Date().toISOString(), cost: checkIn?.cost });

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
      {checkIn && (
        <div className="field">
          <label htmlFor={`${uid}-cost`}>{t.costCheckin} <span className="opt">{shareCopy[language].optional}</span></label>
          <p className="hint" id={`${uid}-cost-hint`}>{t.costCheckinHint}</p>
          <input
            id={`${uid}-cost`}
            type="text"
            inputMode="decimal"
            aria-describedby={costInvalid ? `${uid}-cost-hint ${uid}-cost-error` : `${uid}-cost-hint`}
            aria-invalid={costInvalid ? true : undefined}
            value={costText}
            onChange={e => {
              setCostText(e.target.value);
              const amount = e.target.value.trim() === '' ? null : parseAmount(e.target.value);
              onChange({ ...checkIn, cost: amount ?? undefined, at: new Date().toISOString() });
            }}
          />
          {costInvalid && <p className="error" id={`${uid}-cost-error`}>{t.costInvalid}</p>}
        </div>
      )}
      {checkIn && draft && onSend
        ? (
          <div className="checkin-draft">
            <p className="muted small">{inviteCopy[language].draftNote}</p>
            <button type="button" className="btn ghost" onClick={onSend}>{inviteCopy[language].draftSend}</button>
          </div>
        )
        : checkIn && <p className="muted small">{syncNote ?? t.checkinSaved}</p>}
    </fieldset>
  );
}
