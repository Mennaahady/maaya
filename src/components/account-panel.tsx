'use client';

import { googleClientId } from '@/infrastructure/auth/google-id';
import { appleSheet } from '@/infrastructure/native/apple-sign-in';
import { isNative } from '@/infrastructure/native/platform';
import { GoogleButton } from './google-button';
import { useEffect, useState } from 'react';
import type { Backend, Session } from '@/infrastructure/backend/backend';
import { isEmail } from '@/infrastructure/backend/backend';
import type { Language } from '@/shared/i18n/direction';
import { authRedirect, isAndroidApp } from '@/infrastructure/native/platform';
import { inSocialBrowser } from '@/infrastructure/native/in-app-browser';
import { accountCopy } from './account-copy';
import { RoadScene } from './ahwa/road-scene';
import { copy } from './home-copy';
import { inviteCopy } from './invite-copy';
import { countEvent } from './visit-counter';
import { markSignInStarted } from '@/features/invite/sign-in-flag';
import { BlockedList } from './blocked-list';
import { CreditsPanel } from './credits-panel';
import { PlusPanel } from './plus-panel';
import { MONETIZATION } from '@/features/plus/monetization';

type Props = {
  language: Language;
  backend: Backend;
  session: Session | null;
  onBack: () => void;
  /** Called after the account is deleted, so the screen can drop what it kept on this device. */
  onDeleted: () => void;
  /** The sign-up page has no app bars around it, so it carries the language choice itself. */
  onLanguage?: (language: Language) => void;
  /**
   * Set when the person came here from a prompt to sign in, so "back" returns to where they were. `share` says it was the
   * invitation to share an experience: the screen then says what comes next, and the way back is "Back to guide".
   */
  returning?: { share: boolean } | null;
  onReturn?: () => void;
};

type Step = 'idle' | 'working';

type Method = 'email' | 'apple' | 'google';
const METHODS: Method[] = ['email', 'apple', 'google'];

/** A typed code as digits: spaces dropped, Arabic and Persian digits turned into 0 to 9. */
const asDigits = (value: string) => value
  .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
  .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0))
  .replace(/\s/g, '');

/** NEXT_PUBLIC_SIGN_IN_METHODS names the ways that are set up, so none that would fail is offered. Unset means all. */
function offeredMethods(): Method[] {
  const named = (process.env.NEXT_PUBLIC_SIGN_IN_METHODS ?? '').split(',').map(value => value.trim());
  const chosen = METHODS.filter(method => named.includes(method));
  return chosen.length > 0 ? chosen : METHODS;
}

/** Signed out, this is the sign-up and sign-in page. Signed in, it is the account. */
export function AccountPanel({ language, backend, session, onBack, onDeleted, onLanguage, returning, onReturn }: Props) {
  const t = accountCopy[language];
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(false);
  const [note, setNote] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [step, setStep] = useState<Step>('idle');
  const [confirming, setConfirming] = useState(false);
  // The address a code was sent to. The code box shows once there is one.
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);

  // Read after the first render, so the server and the browser draw the same page.
  const [inApp, setInApp] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setInApp(inSocialBrowser()), []);
  // Updated pages are built once for both phones; Apple sign-in is offered on the iPhone and the website only.
  const [android, setAndroid] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setAndroid(isAndroidApp()), []);

  const redirect = authRedirect();
  // On the website, Google's own button, so Google's screen names maayaapp.com. The store apps keep the browser sheet.
  const googleClient = isNative() ? null : googleClientId();
  // Google refuses to sign anyone in from the browser inside another app.
  const methods = offeredMethods().filter(method => !(inApp && method === 'google') && !(android && method === 'apple'));
  const byEmail = methods.includes('email');

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    if (!isEmail(email)) { setEmailError(true); setNote(null); return; }
    await sendCode(email);
  }

  /** Sends a code to this address, for the first time or again. */
  async function sendCode(address: string) {
    setEmailError(false);
    // Nothing leaves a phone that is offline, so say so instead of "could not send".
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setNote({ kind: 'error', text: t.offline }); return; }
    setStep('working');
    markSignInStarted();
    // A new code for the same address is not a new sign-in.
    if (!sentTo) countEvent('sign-in-started');
    const result = await backend.signInWithEmail(address, redirect);
    setStep('idle');
    if (result.ok) { setSentTo(address); setCode(''); } else countEvent('sign-in-failed-email');
    setNote(result.ok ? { kind: 'ok', text: inApp ? t.linkSentInApp : t.linkSent } : { kind: 'error', text: t.linkFailed });
  }

  async function checkCode(event: React.FormEvent) {
    event.preventDefault();
    const digits = asDigits(code);
    // Supabase codes are 6 to 10 digits, as set in the project.
    if (!sentTo || !/^\d{6,10}$/.test(digits)) { setNote({ kind: 'error', text: t.codeFailed }); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { setNote({ kind: 'error', text: t.offline }); return; }
    setChecking(true);
    const result = await backend.verifyEmailCode(sentTo, digits);
    setChecking(false);
    if (!result.ok) countEvent('sign-in-failed-code');
    // On success the session arrives and this page becomes the account.
    setNote(result.ok ? null : { kind: 'error', text: t.codeFailed });
  }

  async function provider(name: 'apple' | 'google') {
    markSignInStarted();
    countEvent('sign-in-started');
    // iPhone app: the phone's own Apple sheet. If it is closed, nothing happens; if it cannot open, the browser sheet below is the way in.
    if (name === 'apple') {
      const sheet = await appleSheet();
      if (sheet.ok) {
        const signed = await backend.signInWithAppleToken(sheet.token, sheet.nonce, sheet.name);
        if (!signed.ok) { countEvent('sign-in-failed-provider'); setNote({ kind: 'error', text: byEmail ? t.providerFailed : t.providerRetry }); }
        return;
      }
      if (sheet.reason === 'cancelled') return;
    }
    const result = await backend.signInWithProvider(name, redirect);
    if (!result.ok) { countEvent('sign-in-failed-provider'); setNote({ kind: 'error', text: byEmail ? t.providerFailed : t.providerRetry }); }
  }

  async function googleToken(token: string, nonce: string) {
    markSignInStarted();
    countEvent('sign-in-started');
    const result = await backend.signInWithGoogleToken(token, nonce);
    if (!result.ok) { countEvent('sign-in-failed-provider'); setNote({ kind: 'error', text: byEmail ? t.providerFailed : t.providerRetry }); }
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

  const notice = note && <p className={note.kind === 'error' ? 'notice fix' : 'notice'} role={note.kind === 'error' ? 'alert' : 'status'}>{note.text}</p>;
  const legal = (
    <nav className="legal-links" aria-label={`${t.privacy}, ${t.terms}, ${t.support}`}>
      <a href="/privacy">{t.privacy}</a>
      <a href="/terms">{t.terms}</a>
      <a href="/support">{t.support}</a>
    </nav>
  );

  if (!session) {
    return (
      <div className="view account join">
        <header className="join-top">
          <span className="lockup" aria-hidden="true">
            {/* A plain image: next/image writes a style attribute, which the Content-Security-Policy forbids. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="lockup-mark" src="/maaya-mark.svg" alt="" width={360} height={360} />
            <span className="lockup-text"><b>ma’aya<i>.</i></b><span lang="ar">معايا</span></span>
          </span>
          {onLanguage && (
            <label className="language-picker">
              <span className="sr-only">{copy[language].language}</span>
              <select aria-label={copy[language].language} value={language} onChange={e => onLanguage(e.target.value as Language)}>
                <option value="en">EN</option><option value="ar">عربي</option>
              </select>
            </label>
          )}
        </header>

        <div className="join-field">
          <h1 id="view-title" tabIndex={-1}>{t.joinTitle}</h1>
          {/* First, so nobody has to scroll past the sign-in form to find that they need no account. */}
          <button type="button" className="btn on-dark join-skip" onClick={returning?.share ? (onReturn ?? onBack) : onBack}>{returning?.share ? inviteCopy[language].backToGuide : t.skip}</button>
          <RoadScene pauseLabel={copy[language].pauseRoad} />
        </div>

        {notice}

        <section className="account-signin" aria-labelledby="signin-title">
          <h2 id="signin-title">{t.signInTitle}</h2>
          {returning?.share ? <p className="notice" role="status">{inviteCopy[language].accountNext}</p> : <p className="hint">{t.signInWhy}</p>}
          {inApp && <p className="notice">{byEmail ? t.useEmail : t.openInBrowser}</p>}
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
          {byEmail && sentTo && (
            <form onSubmit={checkCode} noValidate>
              <div className="field">
                <label htmlFor="account-code">{t.codeLabel}</label>
                <input id="account-code" type="text" inputMode="numeric" autoComplete="one-time-code" dir="ltr" value={code} onChange={e => setCode(e.target.value)} />
              </div>
              <div className="actions">
                <button type="submit" className="btn" disabled={checking}>{checking ? t.codeChecking : t.codeSubmit}</button>
                <button type="button" className="btn ghost" disabled={step === 'working' || checking} onClick={() => { void sendCode(sentTo); }}>{t.resend}</button>
              </div>
            </form>
          )}
          {byEmail && methods.length > 1 && <p className="hint">{t.or}</p>}
          <div className="join-ways">
            {methods.includes('apple') && <button type="button" className="btn" onClick={() => provider('apple')}>{t.apple}</button>}
            {methods.includes('google') && (googleClient
              ? <GoogleButton clientId={googleClient} language={language} onToken={googleToken} fallback={<button type="button" className="btn" onClick={() => provider('google')}>{t.google}</button>} />
              : <button type="button" className="btn" onClick={() => provider('google')}>{t.google}</button>)}
          </div>
        </section>

        {legal}
      </div>
    );
  }

  // Who the screen greets: the first name from sign-in, else the part of the email before the @.
  const displayName = session.firstName ?? (session.email ? session.email.split('@')[0] : t.signedInNoEmail);
  const initial = (displayName.match(/[\p{L}\p{N}]/u)?.[0] ?? '·').toLocaleUpperCase();

  return (
    <div className="view account profile">
      <button type="button" className="btn ghost back" onClick={onBack}>{t.back}</button>
      <h1 id="view-title" tabIndex={-1} className="view-title">{t.title}</h1>

      {notice}

      <section className="profile-hero" aria-labelledby="session-title">
        <span className="avatar" aria-hidden="true">{initial}</span>
        <div className="profile-who">
          <h2 id="session-title" dir="auto">{displayName}</h2>
          {session.email && <p className="profile-email" dir="ltr">{t.signedInAs.replace('{email}', session.email)}</p>}
        </div>
        <button type="button" className="btn ghost profile-signout" onClick={signOut}>{t.signOut}</button>
      </section>

      <div className="account-cards">
        {MONETIZATION && <CreditsPanel language={language} backend={backend} />}

        {MONETIZATION && <PlusPanel language={language} backend={backend} />}

        <BlockedList language={language} backend={backend} />

        <section className="account-delete" aria-labelledby="delete-title">
            <h2 id="delete-title">{t.deleteTitle}</h2>
            <p>{t.deleteBody}</p>
            {!confirming ? (
              <button type="button" className="btn ghost danger" onClick={() => setConfirming(true)}>{t.deleteStart}</button>
            ) : (
              <div className="actions" role="group" aria-label={t.deleteTitle}>
                <button type="button" className="btn danger" onClick={deleteAccount} disabled={step === 'working'}>{step === 'working' ? t.deleting : t.deleteConfirm}</button>
                <button type="button" className="btn ghost" onClick={() => setConfirming(false)} disabled={step === 'working'}>{t.deleteCancel}</button>
              </div>
            )}
        </section>
      </div>

    </div>
  );
}
