'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { FEEDBACK_EMAIL, feedbackDraft, GOAL_MAX, MISSING_MAX, missingFields, type Found } from '@/features/feedback/draft';
import { deviceStore } from '@/features/journey/storage';
import { isNative } from '@/infrastructure/native/platform';
import type { Language } from '@/shared/i18n/direction';
import { feedbackCopy } from './feedback-copy';

const HIDDEN_KEY = 'maaya.feedback.hidden.v1';
/** A second tap this soon after the first is the same tap, so it does not open a second draft. */
const TAP_GAP_MS = 1500;
const FOUND: Found[] = ['yes', 'partly', 'no'];

const openMailApp = (href: string) => { window.location.href = href; };

type Props = {
  language: Language;
  /** How the mail link is opened. Only a test changes it. */
  open?: (href: string) => void;
  /** Start with the form showing, for a page that is only the form. */
  startOpen?: boolean;
};

/**
 * "Give feedback": three questions that become a draft email in the person's own mail app, to the support address.
 * There is no server to send it to yet, so nothing here says it was sent, and the address is shown to copy.
 * Guests can use it. It is a website thing: the store apps do not draw it.
 */
export function Feedback(props: Props) {
  return isNative() ? null : <FeedbackForm {...props} />;
}

function FeedbackForm({ language, open = openMailApp, startOpen = false }: Props) {
  const t = feedbackCopy[language];
  const id = useId();
  const [showing, setShowing] = useState(startOpen);
  const [goal, setGoal] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [missing, setMissing] = useState('');
  const [needed, setNeeded] = useState<('goal' | 'found')[]>([]);
  const [drafted, setDrafted] = useState(false);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const lastTap = useRef(0);
  const goalBox = useRef<HTMLInputElement>(null);

  if (!showing) return <button type="button" className="btn ghost" onClick={() => setShowing(true)}>{t.open}</button>;

  const submit = () => {
    const now = Date.now();
    if (now - lastTap.current < TAP_GAP_MS) return;
    const answers = { goal, found, missing };
    const absent = missingFields(answers);
    setNeeded(absent);
    if (absent.length > 0) {
      if (absent[0] === 'goal') goalBox.current?.focus();
      return;
    }
    lastTap.current = now;
    open(feedbackDraft(answers, language).href);
    setDrafted(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(FEEDBACK_EMAIL);
      setCopyNote(t.copied);
    } catch {
      setCopyNote(t.copyFailed);
    }
  };

  return (
    <form className="feedback" onSubmit={e => { e.preventDefault(); submit(); }} noValidate>
      <div className="field">
        <label htmlFor={`${id}-goal`}>{t.goal}</label>
        <input ref={goalBox} id={`${id}-goal`} type="text" maxLength={GOAL_MAX} value={goal} onChange={e => setGoal(e.target.value)} aria-required="true" aria-invalid={needed.includes('goal') || undefined} dir="auto" />
      </div>
      <fieldset className="kinds">
        <legend>{t.foundQuestion}</legend>
        <div className="chips">
          {FOUND.map(value => (
            <label key={value} className={found === value ? 'chip on' : 'chip'}>
              <input type="radio" name={`${id}-found`} checked={found === value} onChange={() => setFound(value)} />{t.found[value]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor={`${id}-missing`}>{t.missing} <span className="muted">{t.optional}</span></label>
        <textarea id={`${id}-missing`} rows={3} maxLength={MISSING_MAX} value={missing} onChange={e => setMissing(e.target.value)} dir="auto" />
      </div>
      <p className="hint">{t.privacy}</p>
      {needed.length > 0 && (
        <div role="alert" className="error">
          {needed.includes('goal') && <p>{t.needGoal}</p>}
          {needed.includes('found') && <p>{t.needFound}</p>}
        </div>
      )}
      <div className="actions">
        <button type="submit" className="btn">{drafted ? t.sendAgain : t.send}</button>
        {!startOpen && <button type="button" className="link-btn" onClick={() => setShowing(false)}>{t.close}</button>}
      </div>
      {drafted && <p className="notice" role="status">{t.drafted}</p>}
      <p className="hint">{t.addressLabel} <bdi className="feedback-address">{FEEDBACK_EMAIL}</bdi>
        {' '}<button type="button" className="link-btn" onClick={() => { void copy(); }}>{t.copy}</button></p>
      {copyNote && <p className="hint" role="status">{copyNote}</p>}
    </form>
  );
}

/**
 * A small card on the home screen that asks for feedback. It does not interrupt: it sits below the guides, and once
 * dismissed it stays away on this device. The footer's "Give feedback" link and the button after a guide's last step stay.
 */
export function FeedbackInvite({ language }: { language: Language }) {
  const t = feedbackCopy[language];
  const [shown, setShown] = useState(false);
  const titleId = useId();
  useEffect(() => {
    // Drawn only after the page is up, so a visitor who dismissed it never sees it flash back.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!isNative() && deviceStore()?.getItem(HIDDEN_KEY) !== '1') setShown(true);
  }, []);
  if (!shown) return null;
  return (
    <section className="notice feedback-invite" aria-labelledby={titleId}>
      <h2 id={titleId}>{t.inviteTitle}</h2>
      <p>{t.inviteBody}</p>
      <div className="feedback-invite-actions">
        <Feedback language={language} />
        <button type="button" className="link-btn" onClick={() => { deviceStore()?.setItem(HIDDEN_KEY, '1'); setShown(false); }}>{t.dismiss}</button>
      </div>
    </section>
  );
}
