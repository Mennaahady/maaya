'use client';

import { useEffect, useState } from 'react';
import type { Backend } from '@/lib/backend/backend';
import type { Blocked } from '@/lib/backend/people';
import type { Language } from '@/lib/i18n/direction';
import { accountCopy } from './account-copy';

type State = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; items: Blocked[] };

/** What the signed-in person blocked, so they can undo it. */
export function BlockedList({ language, backend }: { language: Language; backend: Backend }) {
  const t = accountCopy[language];
  const [state, setState] = useState<State>({ status: 'loading' });
  const [undoFailed, setUndoFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    backend.listBlocked().then(result => { if (alive) setState(result.ok ? { status: 'ready', items: result.value } : { status: 'failed' }); });
    return () => { alive = false; };
  }, [backend]);

  async function undo(id: string) {
    setUndoFailed(false);
    const result = await backend.unblock(id);
    if (!result.ok) { setUndoFailed(true); return; }
    setState(current => (current.status === 'ready' ? { status: 'ready', items: current.items.filter(item => item.id !== id) } : current));
  }

  return (
    <section className="account-blocked" aria-labelledby="blocked-title">
      <div className="card-head"><h3 id="blocked-title">{t.blockedTitle}</h3>{state.status === 'ready' && state.items.length > 0 && <span className="pill">{state.items.length}</span>}</div>
      {state.status === 'failed' && <p className="error">{t.blockedFailed}</p>}
      {state.status === 'ready' && (state.items.length === 0 ? <p className="hint">{t.blockedNone}</p> : (
        <>
          <p className="hint">{t.blockedBody}</p>
          <ul>
            {state.items.map(item => (
              <li key={item.id}>
                <span dir="auto">{item.label}</span>
                <button type="button" className="link-btn" onClick={() => undo(item.id)}>{t.unblock}</button>
              </li>
            ))}
          </ul>
        </>
      ))}
      {undoFailed && <p className="error" role="alert">{t.unblockFailed}</p>}
    </section>
  );
}
