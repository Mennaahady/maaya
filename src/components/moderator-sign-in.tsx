'use client';

import { useState } from 'react';
import { googleClientId } from '@/infrastructure/auth/google-id';
import { isEmail, type Backend, type Provider } from '@/infrastructure/backend/backend';
import { GoogleButton } from './google-button';

/**
 * Sign-in for the moderation page. The website has no app screens, so moderators sign in here, with the same
 * account they use in the app. Being signed in gives nothing by itself: the database lets only accounts listed
 * as moderators read or change anything.
 */
export function ModeratorSignIn({ backend }: { backend: Backend }) {
  const [email, setEmail] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const back = () => `${window.location.origin}/moderate`;

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    if (!isEmail(email)) { setNote({ ok: false, text: 'Type the email address of your Ma’aya account.' }); return; }
    setSending(true);
    const result = await backend.signInWithEmail(email, back());
    setSending(false);
    setNote(result.ok ? { ok: true, text: 'Check your email and open the link in this browser.' } : { ok: false, text: 'The link could not be sent. Try again.' });
  }

  async function withProvider(provider: Provider) {
    const result = await backend.signInWithProvider(provider, back());
    if (!result.ok) setNote({ ok: false, text: 'That sign-in did not work. Try again.' });
  }

  async function withGoogleToken(token: string, nonce: string) {
    const result = await backend.signInWithGoogleToken(token, nonce);
    if (!result.ok) setNote({ ok: false, text: 'That sign-in did not work. Try again.' });
  }

  const googleClient = googleClientId();
  const googleRedirect = <button type="button" className="btn ghost" onClick={() => withProvider('google')}>Continue with Google</button>;

  return (
    <section aria-labelledby="mod-sign-in">
      <h2 id="mod-sign-in">Sign in to moderate</h2>
      <p className="hint">Use the same account you use in the app.</p>
      <form onSubmit={sendLink} noValidate>
        <div className="field">
          <label htmlFor="mod-email">Email</label>
          <input id="mod-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <button type="submit" className="btn" disabled={sending}>{sending ? 'Sending…' : 'Email me a sign-in link'}</button>
      </form>
      <div className="actions">
        {googleClient ? <GoogleButton clientId={googleClient} language="en" onToken={withGoogleToken} fallback={googleRedirect} /> : googleRedirect}
        <button type="button" className="btn ghost" onClick={() => withProvider('apple')}>Continue with Apple</button>
      </div>
      {note && <p className={note.ok ? 'notice' : 'notice fix'} role="status">{note.text}</p>}
    </section>
  );
}
