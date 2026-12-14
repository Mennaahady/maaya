'use client';

import { useEffect, useState } from 'react';
import type { Backend } from '@/lib/backend/backend';
import type { Language } from '@/lib/i18n/direction';
import { isNative } from '@/lib/native/platform';
import { PASSES, priceLabel, type PassId } from '@/lib/plus/passes';
import { startCheckout } from '@/lib/plus/client';
import { plusCopy } from './plus-copy';

type Props = { language: Language; backend: Backend };
type Until = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; until: string | null };

const dateText = (iso: string, language: Language) => new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

/** Plus on the account screen: when it ends, or the two passes to buy. Buying happens on the website, never inside a store app. */
export function PlusPanel({ language, backend }: Props) {
  const t = plusCopy[language];
  const [until, setUntil] = useState<Until>({ state: 'loading' });
  const [note, setNote] = useState<string | null>(null);
  const [working, setWorking] = useState<PassId | null>(null);
  const native = isNative();
  // Someone with Plus is not asked to pay: the passes show only when they ask to add time.
  const [adding, setAdding] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');

  async function redeem(event: React.FormEvent) {
    event.preventDefault();
    if (!code.trim()) return;
    setNote(null);
    const result = await backend.redeemPromo(code.trim());
    const value = result.ok ? result.value : null;
    if (value === 'ok') {
      const next = await backend.plusUntil();
      setUntil(next.ok ? { state: 'ready', until: next.value } : { state: 'failed' });
      setCodeOpen(false);
      return;
    }
    setNote(value === 'used-up' ? t.codeUsedUp : value === 'already' ? t.codeAlready : value === 'invalid' ? t.codeInvalid : value === 'signed-out' ? t.needSignIn : t.codeFailed);
  }

  useEffect(() => {
    let alive = true;
    void backend.plusUntil().then(result => { if (alive) setUntil(result.ok ? { state: 'ready', until: result.value } : { state: 'failed' }); });
    return () => { alive = false; };
  }, [backend]);

  async function buy(pass: PassId) {
    setNote(null);
    setWorking(pass);
    const token = await backend.accessToken();
    if (!token) { setWorking(null); setNote(t.needSignIn); return; }
    const result = await startCheckout(token, pass, language);
    if (result.ok) { setNote(t.opening); window.location.assign(result.url); return; }
    setWorking(null);
    setNote(result.reason === 'sign-in' ? t.needSignIn : result.reason === 'busy' ? t.busy : t.unavailable);
  }

  const active = until.state === 'ready' ? until.until : null;

  return (
    <section className="account-plus" aria-labelledby="plus-title">
      <div className="card-head">
        <h2 id="plus-title">{t.title}</h2>
        {until.state === 'ready' && <span className={active ? 'pill on' : 'pill'}>{active ? t.statusOn : t.statusFree}</span>}
      </div>
      {until.state === 'failed' && <p className="notice fix" role="alert">{t.loadFailed}</p>}
      {active && <p className="notice" role="status">{t.active.replace('{date}', dateText(active, language))}</p>}
      {!active && <p>{t.lead}</p>}
      {native ? (
        <p className="hint">{t.native}</p>
      ) : active && !adding ? (
        <button type="button" className="btn ghost" onClick={() => setAdding(true)}>{t.more}</button>
      ) : until.state !== 'loading' && (
        <>
          <div className="actions" role="group" aria-label={t.title}>
            {(Object.keys(PASSES) as PassId[]).map(pass => (
              <button key={pass} type="button" className={pass === 'year' ? 'btn' : 'btn ghost'} onClick={() => buy(pass)} disabled={working !== null}>
                {PASSES[pass].label[language]} · {priceLabel(pass, language)}
              </button>
            ))}
          </div>
        </>
      )}
      {/* Website only: the app stores do not allow a code of our own to open paid features inside an app. */}
      {!native && !active && until.state === 'ready' && (codeOpen ? (
        <form className="promo-row" onSubmit={redeem}>
          <input aria-label={t.codeLabel} placeholder={t.codeLabel} maxLength={40} autoCapitalize="characters" autoComplete="off" value={code} onChange={event => setCode(event.target.value)} />
          <button type="submit" className="btn">{t.useCode}</button>
        </form>
      ) : <button type="button" className="link-btn" onClick={() => setCodeOpen(true)}>{t.haveCode}</button>)}
      {note && <p className="notice" role="status">{note}</p>}
    </section>
  );
}
