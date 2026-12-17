'use client';

import { useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { Language } from '@/shared/i18n/direction';
import { peopleCopy } from './people-copy';

type Props = {
  language: Language;
  backend: Backend | null;
  signedIn: boolean;
  targetType: 'story' | 'place';
  targetId: string;
  /** The writing carries a first name. A block never joins an author's signed and anonymous writing, so it says which. */
  signed?: boolean;
  onSignIn?: () => void;
  /** Called once the server has the block, so the screen can drop what is now hidden. */
  onBlocked: () => void;
};

/** Anything a person posted can be blocked from. Both app stores expect this for user-generated content. */
export function BlockButton({ language, backend, signedIn, targetType, targetId, signed = false, onSignIn, onBlocked }: Props) {
  const t = peopleCopy[language];
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');

  if (!backend) return null;

  async function block() {
    if (!backend) return;
    setState('sending');
    const result = await backend.blockAuthor(targetType, targetId);
    if (!result.ok) { setState('failed'); return; }
    setOpen(false);
    setState('idle');
    onBlocked();
  }

  if (!open) return <button type="button" className="link-btn" onClick={() => setOpen(true)}>{t.block}</button>;

  return (
    <div className="report-form" role="group" aria-label={t.block}>
      <p className="hint">{!signedIn ? t.blockNeedSignIn : signed ? t.blockSigned : t.blockAnonymous}</p>
      {state === 'failed' && <p className="error" role="alert">{t.blockFailed}</p>}
      <div className="actions">
        {signedIn
          ? <button type="button" className="btn ghost danger" onClick={block} disabled={state === 'sending'}>{state === 'sending' ? t.blocking : t.blockConfirm}</button>
          : onSignIn && <button type="button" className="btn ghost" onClick={onSignIn}>{t.reportSignIn}</button>}
        <button type="button" className="link-btn" onClick={() => setOpen(false)}>{t.cancel}</button>
      </div>
    </div>
  );
}
