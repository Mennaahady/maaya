'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { MyQueueEntry } from '@/infrastructure/backend/office-community';
import type { Language } from '@/shared/i18n/direction';
import type { OfficeId, WaitBand } from '@/features/office-reports/offices';
import { currentQueue, minutesAgo, REFRESH_MS, type CurrentRow } from '@/features/office-reports/queue';
import { WAIT_ORDER } from '@/features/office-reports/summary';
import { officeReportsCopy } from './office-reports-copy';

type Props = { language: Language; officeId: OfficeId; backend: Backend; signedIn: boolean; onSignIn: () => void };

/** How often the screen checks whether what it shows is still true. */
const TICK_MS = 10_000;

/**
 * How an office is at this moment, from people there. Asked when the screen opens, when the app comes back,
 * on request and every minute while it is visible. Never a prediction.
 */
export function CurrentQueuePanel({ language, officeId, backend, signedIn, onSignIn }: Props) {
  const t = officeReportsCopy[language];
  const uid = useId();
  const locale = language === 'ar' ? 'ar-EG' : 'en-GB';
  const numbers = new Intl.NumberFormat(locale);
  const [rows, setRows] = useState<CurrentRow[]>([]);
  const [failed, setFailed] = useState(false);
  const [online, setOnline] = useState(true);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [mine, setMine] = useState<MyQueueEntry[]>([]);
  const [open, setOpen] = useState(false);
  const [wait, setWait] = useState<WaitBand>('30-60');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const alive = useRef(true);

  const load = useCallback(async () => {
    const result = await backend.listCurrentQueue(officeId);
    if (!alive.current) return;
    setFailed(!result.ok);
    if (result.ok) { setRows(result.value); setCheckedAt(new Date()); }
    setNow(new Date());
  }, [backend, officeId]);

  const loadMine = useCallback(async () => {
    if (!signedIn) return;
    const result = await backend.listMyQueueNow();
    if (alive.current && result.ok) setMine(result.value);
  }, [backend, signedIn]);

  useEffect(() => {
    alive.current = true;
    const visible = () => document.visibilityState === 'visible';
    const refresh = () => { if (visible() && navigator.onLine) void load(); };
    const network = () => { setOnline(navigator.onLine); refresh(); };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOnline(navigator.onLine);
    void load();
    void loadMine();
    const poll = window.setInterval(refresh, REFRESH_MS);
    const tick = window.setInterval(() => { if (visible()) setNow(new Date()); }, TICK_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', network);
    window.addEventListener('offline', network);
    return () => {
      alive.current = false;
      window.clearInterval(poll);
      window.clearInterval(tick);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', network);
      window.removeEventListener('offline', network);
    };
  }, [load, loadMine]);

  const queue = online ? currentQueue(rows, officeId, now) : null;
  const unavailable = !online || (failed && !queue);
  const recent = mine.filter(entry => entry.officeId === officeId && minutesAgo(entry.at, now) < 60);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    const result = await backend.submitQueueNow(officeId, wait);
    if (!alive.current) return;
    setSending(false);
    if (!result.ok) { setNote(result.reason === 'duplicate' ? t.tooSoon : result.reason === 'too-many' ? t.tooMany : t.failedSend); return; }
    setOpen(false);
    setNote(t.saidNow);
    await Promise.all([load(), loadMine()]);
  }

  async function withdraw(id: string) {
    const result = await backend.withdrawQueueNow(id);
    if (!alive.current) return;
    if (!result.ok) { setNote(t.failedSend); return; }
    setNote('');
    setMine(current => current.filter(entry => entry.id !== id));
    await load();
  }

  return (
    <section className="current-queue" aria-labelledby={`${uid}-title`}>
      <h3 id={`${uid}-title`}>{t.nowTitle}</h3>
      <div aria-live="polite">
        {queue ? (
          <>
            <p>{t.nowPeople.replace('{n}', numbers.format(queue.people))}</p>
            <ul>{queue.bands.map(band => <li key={band.wait}>{t.nowBand.replace('{band}', t.waits[band.wait]).replace('{n}', numbers.format(band.people))}</li>)}</ul>
            <p className="hint">{queue.disagree ? `${t.nowDisagree} ` : ''}{t.nowAge.replace('{m}', numbers.format(minutesAgo(queue.latestAt, now)))} {t.label}</p>
          </>
        ) : unavailable ? (
          <p className="gap">{t.nowUnavailable} {checkedAt ? t.lastChecked.replace('{time}', new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(checkedAt)) : t.neverChecked}</p>
        ) : (
          <p className="muted">{t.nowNone}</p>
        )}
      </div>
      <button type="button" className="link-btn" onClick={() => { void load(); }}>{t.refresh}</button>

      {!signedIn && <div className="actions"><button type="button" className="btn ghost" onClick={onSignIn}>{t.imHereSignedOut}</button></div>}
      {signedIn && !open && <div className="actions"><button type="button" className="btn ghost" onClick={() => { setOpen(true); setNote(''); }}>{t.imHere}</button></div>}
      {signedIn && open && (
        <form className="office-form" onSubmit={send}>
          <fieldset className="display-choice">
            <legend>{t.howLong}</legend>
            {WAIT_ORDER.map(value => <label key={value} className="check-line"><input type="radio" name={`${uid}-wait`} checked={wait === value} onChange={() => setWait(value)} />{t.waits[value]}</label>)}
          </fieldset>
          <div className="actions">
            <button type="submit" className="btn" disabled={sending}>{sending ? t.sending : t.sayNow}</button>
            <button type="button" className="link-btn" onClick={() => setOpen(false)}>{t.cancel}</button>
          </div>
        </form>
      )}
      {note && <p className="notice" role="status">{note}</p>}
      {recent.map(entry => (
        <p key={entry.id} className="hint">{t.waits[entry.wait]} <button type="button" className="link-btn" onClick={() => { void withdraw(entry.id); }}>{t.withdraw}</button></p>
      ))}
    </section>
  );
}
