'use client';

import { useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import { REPORT_REASONS, type ReportReason, type ReportTarget } from '@/infrastructure/backend/people';
import type { Language } from '@/shared/i18n/direction';
import { peopleCopy } from './people-copy';

type Props = {
  language: Language;
  backend: Backend | null;
  signedIn: boolean;
  targetType: ReportTarget;
  targetId: string;
  /** Shown when someone who is not signed in tries to report. */
  onSignIn?: () => void;
  /** Text sent with the report so a moderator can see what is being reported, and a note telling the person so. */
  attach?: { text: string; note: string };
};

/** Every story, place and AI answer can be reported. Both app stores require a way to do this for user-generated content. */
export function ReportButton({ language, backend, signedIn, targetType, targetId, onSignIn, attach }: Props) {
  const t = peopleCopy[language];
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('inaccurate');
  const [detail, setDetail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  if (!backend) return null;
  if (state === 'sent') return <p className="notice" role="status">{t.reportThanks}</p>;

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!backend) return;
    setState('sending');
    const full = attach ? `${detail.trim()}\n${attach.text}`.trim().slice(0, 500) : detail;
    const result = await backend.report({ targetType, targetId, reason, detail: full });
    setState(result.ok ? 'sent' : 'failed');
  }

  if (!open) return <button type="button" className="link-btn" onClick={() => setOpen(true)}>{t.report}</button>;

  if (!signedIn) {
    return (
      <div className="report-form">
        <p className="hint">{t.reportNeedSignIn}</p>
        <div className="actions">
          {onSignIn && <button type="button" className="btn ghost" onClick={onSignIn}>{t.reportSignIn}</button>}
          <button type="button" className="link-btn" onClick={() => setOpen(false)}>{t.cancel}</button>
        </div>
      </div>
    );
  }

  return (
    <form className="report-form" onSubmit={send} aria-label={t.reportTitle}>
      <div className="field">
        <label htmlFor={`report-reason-${targetId}`}>{t.reportReason}</label>
        <select id={`report-reason-${targetId}`} value={reason} onChange={e => setReason(e.target.value as ReportReason)}>
          {REPORT_REASONS.map(value => <option key={value} value={value}>{t.reasons[value]}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`report-detail-${targetId}`}>{t.reportDetail}</label>
        <textarea id={`report-detail-${targetId}`} rows={2} maxLength={500} value={detail} onChange={e => setDetail(e.target.value)} />
      </div>
      {attach && <p className="hint">{attach.note}</p>}
      {state === 'failed' && <p className="error" role="alert">{t.reportFailed}</p>}
      <div className="actions">
        <button type="submit" className="btn ghost" disabled={state === 'sending'}>{state === 'sending' ? t.reportSending : t.reportSend}</button>
        <button type="button" className="link-btn" onClick={() => setOpen(false)}>{t.cancel}</button>
      </div>
    </form>
  );
}
