'use client';

import { useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { Language } from '@/shared/i18n/direction';
import { PASSES, priceLabel, type PassId } from '@/features/plus/passes';
import { startCheckout } from '@/features/plus/client';
import { saveWaiting } from '@/features/plus/waiting-question';
import { deviceStore } from '@/features/journey/storage';
import { followUpCopy } from './follow-up-copy';
import { plusCopy } from './plus-copy';

type Props = {
  language: Language;
  backend: Backend;
  signedIn: boolean;
  onSignIn(): void;
  /** A question already asked and held back for Plus. Without it, the box to type a follow-up shows first. */
  asked?: string;
};

const PASS_IDS = Object.keys(PASSES) as PassId[];
/** Months of a year's pass that come free against paying month by month. */
const MONTHS_FREE = Math.floor((PASSES.month.minor * 12 - PASSES.year.minor) / PASSES.month.minor);

const Lock = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

/** Under the free full answer of the day: a follow-up box, and the Plus offer that keeps what was typed. */
export function FollowUpPlus({ language, backend, signedIn, onSignIn, asked }: Props) {
  const t = followUpCopy[language];
  const [text, setText] = useState('');
  const [waiting, setWaiting] = useState(asked ?? '');
  const [pass, setPass] = useState<PassId>('year');
  const [note, setNote] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  function hold(question: string) {
    if (!question.trim()) return;
    saveWaiting(deviceStore(), question.trim());
    setWaiting(question.trim());
  }

  async function buy() {
    saveWaiting(deviceStore(), waiting);
    if (!signedIn) { onSignIn(); return; }
    const words = plusCopy[language];
    setNote(null);
    setWorking(true);
    const token = await backend.accessToken();
    if (!token) { setWorking(false); setNote(words.needSignIn); return; }
    const result = await startCheckout(token, pass, language);
    if (result.ok) { setNote(words.opening); window.location.assign(result.url); return; }
    setWorking(false);
    setNote(result.reason === 'sign-in' ? words.needSignIn : result.reason === 'busy' ? words.busy : words.unavailable);
  }

  if (!waiting) {
    return (
      <form className="follow-up" lang={language} onSubmit={event => { event.preventDefault(); hold(text); }}>
        <p className="follow-title">{t.title}</p>
        <div className="follow-chips">
          {t.chips.map(chip => (
            <button key={chip} type="button" className="follow-chip" aria-label={`${chip} (${t.needsPlus})`} onClick={() => hold(chip)}><Lock />{chip}</button>
          ))}
        </div>
        <div className="follow-row">
          <input aria-label={t.label} placeholder={`${t.label}…`} maxLength={500} value={text} onChange={event => setText(event.target.value)} />
          <button type="submit" className="btn">{t.send}</button>
        </div>
      </form>
    );
  }

  return (
    <section className="plus-offer" lang={language} aria-labelledby="plus-offer-title">
      <div className="plus-waiting">
        <p className="hint">{t.waiting}</p>
        <p dir="auto"><b>{waiting}</b></p>
      </div>
      <h4 id="plus-offer-title">{t.heading}</h4>
      <ul className="plus-points">{t.points.map(point => <li key={point}>{point}</li>)}</ul>
      <fieldset className="pass-cards">
        <legend className="sr-only">{t.passes}</legend>
        {PASS_IDS.map(id => (
          <label key={id} className={id === pass ? 'pass-card on' : 'pass-card'}>
            <input type="radio" name="plus-pass" value={id} checked={id === pass} onChange={() => setPass(id)} />
            <span>{PASSES[id].label[language]}</span>
            <b>{priceLabel(id, language)}</b>
            {id === 'year' && MONTHS_FREE > 0 && <small>{t.free.replace('{n}', new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en').format(MONTHS_FREE))}</small>}
          </label>
        ))}
      </fieldset>
      <button type="button" className="btn plus-buy" onClick={buy} disabled={working}>{signedIn ? t.buy : t.signIn}</button>
      <p className="hint plus-once">{t.once}</p>
      {note && <p className="notice" role="status">{note}</p>}
      {!asked && <p className="plus-once"><button type="button" className="link-btn" onClick={() => setWaiting('')}>{t.notNow}</button></p>}
    </section>
  );
}
