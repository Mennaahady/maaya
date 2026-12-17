'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { Language } from '@/shared/i18n/direction';
import { isNative } from '@/infrastructure/native/platform';
import { PASSES, priceLabel, type PassId } from '@/features/plus/passes';
import { startCheckout } from '@/features/plus/client';
import { nativeBridge, StoreError, syncPurchases, type StoreBridge, type SyncSummary } from '@/features/plus/store-client';
import { plusCopy } from './plus-copy';

type Props = {
  language: Language;
  backend: Backend;
  /** The store of the iPhone or Android app. Tests pass a fake; in the app it is made here, and on the website there is none. */
  bridge?: StoreBridge;
};
type Prices = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; text: Partial<Record<PassId, string>> };
type Until = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; until: string | null };

const dateText = (iso: string, language: Language) => new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

/**
 * Plus on the account screen: when it ends, or the two passes to buy. On the website the passes are paid by card on Kashier's page.
 * In the iPhone and Android apps they are bought through Apple or Google Play, at the store's own price, and the server checks each purchase.
 */
export function PlusPanel({ language, backend, bridge: given }: Props) {
  const t = plusCopy[language];
  const [until, setUntil] = useState<Until>({ state: 'loading' });
  const [note, setNote] = useState<string | null>(null);
  const [working, setWorking] = useState<PassId | null>(null);
  const native = isNative() || Boolean(given);
  const bridge = useMemo(() => given ?? (isNative() ? nativeBridge() : null), [given]);
  const store = bridge?.store ?? null;
  const [prices, setPrices] = useState<Prices>({ state: 'loading' });
  const [restoring, setRestoring] = useState(false);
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

  const refresh = async () => {
    const next = await backend.plusUntil();
    setUntil(next.ok ? { state: 'ready', until: next.value } : { state: 'failed' });
  };

  /** What to tell the person after the server has looked at their purchases, in order of what matters most. */
  const say = (summary: SyncSummary, found: 'bought' | 'restored'): string | null => {
    if (summary.granted + summary.already > 0) return found === 'bought' ? t.bought : t.restoredFound;
    if (summary.pending > 0) return t.pendingStore;
    if (summary.wrongAccount > 0) return t.wrongAccount;
    if (summary.refunded > 0) return t.refundedStore;
    return summary.failed > 0 ? t.failedStore : null;
  };

  async function loadPrices() {
    if (!bridge) return;
    setPrices({ state: 'loading' });
    const text = await bridge.prices();
    setPrices(text ? { state: 'ready', text } : { state: 'failed' });
  }

  // In the app: the store's prices, then any purchase the store still holds open from before (a payment that was cut off), and later arrivals.
  useEffect(() => {
    if (!bridge?.store) return;
    let alive = true;
    let stop = () => {};
    void bridge.prices().then(text => { if (alive) setPrices(text ? { state: 'ready', text } : { state: 'failed' }); });
    const settle = async (transactions: Parameters<typeof syncPurchases>[2]) => {
      const token = await backend.accessToken();
      if (!token || transactions.length === 0 || !alive) return;
      const summary = await syncPurchases(bridge, token, transactions);
      if (!alive) return;
      if (summary.granted > 0) { await refresh(); if (alive) setNote(t.bought); }
      else if (summary.pending > 0) setNote(t.pendingStore);
    };
    void bridge.held(false).then(settle).catch(() => {});
    void bridge.onArrival(transaction => { void settle([transaction]); }).then(remove => { if (alive) stop = remove; else remove(); }).catch(() => {});
    return () => { alive = false; stop(); };
    // The words and the sign-in are read when a purchase arrives; the store and the backend are what decide whether to listen again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bridge, backend]);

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

  async function buyInApp(pass: PassId) {
    if (!bridge) return;
    setNote(null);
    setWorking(pass);
    try {
      const [session, token] = await Promise.all([backend.getSession(), backend.accessToken()]);
      if (!session || !token) { setNote(t.needSignIn); return; }
      setNote(t.waitingStore);
      let transaction;
      try {
        transaction = await bridge.buy(pass, session.userId);
      } catch (error) {
        const reason = error instanceof StoreError ? error.reason : 'failed';
        setNote(reason === 'cancelled' ? null : reason === 'pending' ? t.pendingStore : t.failedStore);
        return;
      }
      setNote(t.confirming);
      const summary = await syncPurchases(bridge, token, [transaction]);
      if (summary.granted + summary.already > 0) { await refresh(); setAdding(false); }
      setNote(say(summary, 'bought') ?? t.failedStore);
    } finally {
      setWorking(null);
    }
  }

  async function restore() {
    if (!bridge) return;
    setNote(t.restoring);
    setRestoring(true);
    try {
      const token = await backend.accessToken();
      if (!token) { setNote(t.needSignIn); return; }
      let held;
      try { held = await bridge.held(true); } catch { setNote(t.failedStore); return; }
      if (held.length === 0) { setNote(t.restoredNone); return; }
      const summary = await syncPurchases(bridge, token, held);
      if (summary.granted + summary.already > 0) await refresh();
      setNote(say(summary, 'restored') ?? t.restoredNone);
    } finally {
      setRestoring(false);
    }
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
      {!active && <p>{native ? t.leadApp : t.lead}</p>}
      {native ? (
        <>
          {active && !adding ? (
            <button type="button" className="btn ghost" onClick={() => setAdding(true)}>{t.more}</button>
          ) : until.state !== 'loading' && (prices.state === 'failed' ? (
            <>
              <p className="notice fix" role="alert">{t.storeUnavailable}</p>
              <button type="button" className="btn ghost" onClick={() => void loadPrices()}>{t.retry}</button>
            </>
          ) : (
            <>
              <div className="actions" role="group" aria-label={t.title}>
                {(Object.keys(PASSES) as PassId[]).map(pass => (
                  <button key={pass} type="button" className={pass === 'year' ? 'btn' : 'btn ghost'} onClick={() => void buyInApp(pass)} disabled={working !== null || restoring || prices.state !== 'ready'}>
                    {PASSES[pass].label[language]}{prices.state === 'ready' && prices.text[pass] ? ` · ${prices.text[pass]}` : ''}
                  </button>
                ))}
              </div>
              {store && <p className="hint">{store === 'apple' ? t.termsApple : t.termsGoogle}</p>}
            </>
          ))}
          <button type="button" className="link-btn" onClick={() => void restore()} disabled={working !== null || restoring}>{t.restore}</button>
        </>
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
