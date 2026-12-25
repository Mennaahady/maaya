'use client';

import { useEffect, useId, useState } from 'react';
import type { Language } from '@/shared/i18n/direction';
import { deviceStore } from '@/features/journey/storage';
import { dismissInvite, markInviteSeen, mayShowInvite, type InviteStores } from '@/features/invite/share-invite';
import { inviteCopy } from './invite-copy';
import { countEvent } from './visit-counter';

type Props = {
  language: Language;
  /** A guest who has ticked a step of a checklist, where accounts exist. Anything else and the card stays away. */
  ready: boolean;
  /** "Sign in or create a free account": the caller keeps where the person is, and opens the sign-in screen. */
  onSignIn: () => void;
};

const stores = (): InviteStores => {
  let session: Storage | undefined;
  try { session = typeof window === 'undefined' ? undefined : window.sessionStorage; } catch { session = undefined; }
  return { local: deviceStore(), session };
};

/**
 * One calm card below the checklist, after a guest has ticked a step. It is drawn once per browser session, stays away for
 * seven days after "Maybe later", and never moves the page or takes focus. Tapping the main button explains what happens
 * next, and only the button inside that explanation goes to sign-in. Nothing is started or sent before that.
 */
export function ShareInvite({ language, ready, onSignIn }: Props) {
  const t = inviteCopy[language];
  const titleId = useId();
  const [phase, setPhase] = useState<'hidden' | 'card' | 'explain'>('hidden');

  useEffect(() => {
    if (phase !== 'hidden' || !mayShowInvite(stores(), Date.now(), ready)) return;
    // Marked first, so a second run of this effect (or another tab) cannot draw or count it twice.
    markInviteSeen(stores());
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhase('card');
    countEvent('invite-shown');
  }, [ready, phase]);

  if (phase === 'hidden') return null;

  if (phase === 'explain') {
    return (
      <section className="notice share-invite" aria-labelledby={titleId}>
        <h2 id={titleId}>{t.explainTitle}</h2>
        <p>{t.explainSteps}</p>
        <p>{t.explainReview}</p>
        <p>{t.explainDevice}</p>
        <div className="share-invite-actions">
          <button type="button" className="btn" onClick={onSignIn}>{t.explainSignIn}</button>
          <button type="button" className="btn ghost" onClick={() => setPhase('card')}>{t.backToGuide}</button>
        </div>
      </section>
    );
  }

  return (
    <section className="notice share-invite" aria-labelledby={titleId}>
      <h2 id={titleId}>{t.title}</h2>
      <p>{t.body}</p>
      <div className="share-invite-actions">
        <button type="button" className="btn" onClick={() => { countEvent('invite-opened'); setPhase('explain'); }}>{t.accept}</button>
        <button type="button" className="link-btn" onClick={() => { dismissInvite(stores(), Date.now()); countEvent('invite-dismissed'); setPhase('hidden'); }}>{t.later}</button>
      </div>
    </section>
  );
}
