'use client';

import { useState } from 'react';
import type { Backend, Session } from '@/lib/backend/backend';
import { isEmail } from '@/lib/backend/backend';
import type { Language } from '@/lib/i18n/direction';
import { authRedirect } from '@/lib/native/platform';
import { accountCopy } from './account-copy';
import { BlockedList } from './blocked-list';

type Props = {
  language: Language;
  backend: Backend;
  session: Session | null;
  onBack: () => void;
  /** Called after the account is deleted, so the screen can drop what it kept on this device. */
  onDeleted: () => void;
};

type Step = 'idle' | 'working';

type Method = 'email' | 'apple' | 'google';
const METHODS: Method[] = ['email', 'apple', 'google'];

/** NEXT_PUBLIC_SIGN_IN_METHODS names the ways that are set up, so none that would fail is offered. Unset means all. */
function offeredMethods(): Method[] {
  const named = (process.env.NEXT_PUBLIC_SIGN_IN_METHODS ?? '').split(',').map(value => value.trim());
  const chosen = METHODS.filter(method => named.includes(method));
  return chosen.length > 0 ? chosen : METHODS;
}

export function AccountPanel({ language, backend, session, onBack, onDeleted }: Props) {
  const t = accountCopy[language];
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(false);
  const [note, setNote] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [step, setStep] = useState<Step>('idle');
  const [confirming, setConfirming] = useState(false);

  const redirect = authRedirect();
  const methods = offeredMethods();
  const byEmail = methods.includes('email');

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    if (!isEmail(email)) { setEmailError(true); setNote(null); return; }
    setEmailError(false);
    setStep('working');
    const result = await backend.signInWithEmail(email, redirect);
    setStep('idle');
    setNote(result.ok ? { kind: 'ok', text: t.linkSent } : { kind: 'error', text: t.linkFailed });
  }

  async function provider(name: 'apple' | 'google') {
    const result = await backend.signInWithProvider(name, redirect);
    if (!result.ok) setNote({ kind: 'error', text: t.providerFailed });
  }

  async function signOut() {
    const result = await backend.signOut();
    if (!result.ok) setNote({ kind: 'error', text: t.signOutFailed });
  }

  async function deleteAccount() {
    setStep('working');
    const result = await backend.deleteAccount();
    setStep('idle');
    if (result.ok) { setConfirming(false); setNote({ kind: 'ok', text: t.deleted }); onDeleted(); }
    else setNote({ kind: 'error', text: t.deleteFailed });
  }

  return (
    <div className="view account">
      <button type="button" className="btn ghost back" onClick={onBack}>{t.back}</button>
      <h2 id="view-title" tabIndex={-1} className="view-title">{t.title}</h2>
      <p className="lede dark">{t.lead}</p>

      {note && <p className={note.kind === 'error' ? 'notice fix' : 'notice'} role={note.kind === 'error' ? 'alert' : 'status'}>{note.text}</p>}

      {!session ? (
        <section className="account-signin" aria-labelledby="signin-title">
          <h3 id="signin-title">{t.signInTitle}</h3>
          {byEmail && (
            <form onSubmit={sendLink} noValidate>
              <div className="field">
                <label htmlFor="account-email">{t.email}</label>
                <input id="account-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} aria-invalid={emailError} />
                {emailError && <span className="error" role="alert">{t.invalidEmail}</span>}
              </div>
              <button type="submit" className="btn" disabled={step === 'working'}>{step === 'working' ? t.sending : t.sendLink}</button>
            </form>
          )}
          {byEmail && methods.length > 1 && <p className="hint">{t.or}</p>}
          <div className="actions">
            {methods.includes('apple') && <button type="button" className="btn ghost" onClick={() => provider('apple')}>{t.apple}</button>}
            {methods.includes('google') && <button type="button" className="btn ghost" onClick={() => provider('google')}>{t.google}</button>}
          </div>
          <p className="hint">{t.collects}</p>
        </section>
      ) : (
        <section className="account-session" aria-labelledby="session-title">
          <h3 id="session-title">{session.email ? t.signedInAs.replace('{email}', session.email) : t.signedInNoEmail}</h3>
          <p className="hint">{t.audienceNote}</p>
          <div className="actions">
            <button type="button" className="btn ghost" onClick={signOut}>{t.signOut}</button>
          </div>

          <BlockedList language={language} backend={backend} />

          <div className="account-delete">
            <h3>{t.deleteTitle}</h3>
            <p>{t.deleteBody}</p>
            {!confirming ? (
              <button type="button" className="btn ghost danger" onClick={() => setConfirming(true)}>{t.deleteStart}</button>
            ) : (
              <div className="actions" role="group" aria-label={t.deleteTitle}>
                <button type="button" className="btn danger" onClick={deleteAccount} disabled={step === 'working'}>{step === 'working' ? t.deleting : t.deleteConfirm}</button>
                <button type="button" className="btn ghost" onClick={() => setConfirming(false)} disabled={step === 'working'}>{t.deleteCancel}</button>
              </div>
            )}
          </div>
        </section>
      )}

      <nav className="legal-links" aria-label={`${t.privacy}, ${t.terms}, ${t.support}`}>
        <a href="/privacy">{t.privacy}</a>
        <a href="/terms">{t.terms}</a>
        <a href="/support">{t.support}</a>
      </nav>
    </div>
  );
}
