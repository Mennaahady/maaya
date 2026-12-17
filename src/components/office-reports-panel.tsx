'use client';

import { useEffect, useId, useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { Language } from '@/shared/i18n/direction';
import { OFFICES, PAPER_KINDS, type OfficeId, type OfficeReport, type PaperKind, type PaperPattern, type ReportService, type VisitOutcome, type WaitBand } from '@/features/office-reports/offices';
import { PILOT_SERVICES } from '@/features/offices/office-facts';
import { findProcedure } from '@/knowledge/procedures/app-catalog';
import { switches } from '@/shared/switches';
import { cairoDay, daysBefore, summarizeOffices, WAIT_ORDER } from '@/features/office-reports/summary';
import { officeCopy } from './office-copy';
import { officeReportsCopy } from './office-reports-copy';
import { ReportButton } from './report-button';

type Props = {
  language: Language;
  backend: Backend | null;
  signedIn: boolean;
  onSignIn: () => void;
  /** On an office's own screen: only that office's visits, and the form starts on it. */
  officeId?: OfficeId;
};

type Day = 'today' | 'yesterday' | 'earlier';
type Problem = 'duplicate' | 'personal-details' | 'failed' | 'need-day' | null;
type Loaded = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; reports: OfficeReport[] };

const OUTCOMES: VisitOutcome[] = ['done', 'partly', 'sent-away'];
const NOTE_MAX = 200;

/**
 * What people said about recent visits to the passports offices, from the public view (an office shows only once
 * 2 different people reported it), and the form to add a visit. Never called "verified" or "official".
 */
export function OfficeReportsPanel({ language, backend, signedIn, onSignIn, officeId: here }: Props) {
  const base = officeReportsCopy[language];
  const t = here ? { ...base, title: officeCopy[language].visitsHere, empty: officeCopy[language].noVisits, tell: officeCopy[language].shareVisit } : base;
  const uid = useId();
  const numbers = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en');
  const [state, setState] = useState<Loaded>({ status: 'loading' });
  // Raised after a send, so the list is asked for again.
  const [reloads, setReloads] = useState(0);
  const [open, setOpen] = useState(false);
  const [thanks, setThanks] = useState(false);

  const [officeId, setOfficeId] = useState<OfficeId>(here ?? OFFICES[0].id);
  const [day, setDay] = useState<Day>('today');
  const [earlierDate, setEarlierDate] = useState('');
  const [wait, setWait] = useState<WaitBand>('under-30');
  const [extraPapers, setExtraPapers] = useState(false);
  const [outcome, setOutcome] = useState<VisitOutcome>('done');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem>(null);
  // The additions that need the newer database columns.
  const recent = switches().recentReports;
  const [serviceId, setServiceId] = useState<ReportService | ''>('');
  const [kinds, setKinds] = useState<PaperKind[]>([]);
  const [checking, setChecking] = useState(false);
  const [papers, setPapers] = useState<PaperPattern[]>([]);
  const [mine, setMine] = useState<OfficeReport[]>([]);
  const [asking, setAsking] = useState<string | null>(null);
  const [withdrawn, setWithdrawn] = useState(false);

  useEffect(() => {
    if (!backend) return;
    let alive = true;
    (async () => {
      const result = await backend.listOfficeReports();
      if (!alive) return;
      setState(result.ok ? { status: 'ready', reports: result.value } : { status: 'failed' });
    })();
    return () => { alive = false; };
  }, [backend, reloads]);

  useEffect(() => {
    if (!backend || !recent) return;
    let alive = true;
    (async () => {
      const [patterns, own] = await Promise.all([backend.listOfficePapers(), signedIn ? backend.listMyOfficeReports() : null]);
      if (!alive) return;
      if (patterns.ok) setPapers(patterns.value);
      setMine(own?.ok ? own.value : []);
    })();
    return () => { alive = false; };
  }, [backend, recent, signedIn, reloads]);

  const today = cairoDay(new Date());
  const summaries = state.status === 'ready' ? summarizeOffices(state.reports, new Date()).filter(summary => !here || summary.officeId === here) : [];
  const officeName = (id: OfficeId) => OFFICES.find(o => o.id === id)?.name[language] ?? id;

  function visitDay(): string | null {
    if (day === 'today') return today;
    if (day === 'yesterday') return daysBefore(today, 1);
    return earlierDate >= daysBefore(today, 6) && earlierDate <= daysBefore(today, 2) ? earlierDate : null;
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!backend) return;
    const chosen = visitDay();
    if (!chosen) { setProblem('need-day'); return; }
    // First press shows what will be sent; the second sends it.
    if (recent && !checking) { setProblem(null); setChecking(true); return; }
    setSending(true);
    setProblem(null);
    const text = note.trim();
    const result = await backend.submitOfficeReport({ officeId, visitDay: chosen, wait, extraPapers, outcome, ...(text ? { note: text } : {}), ...(recent && serviceId ? { serviceId } : {}), ...(recent && extraPapers && kinds.length ? { paperKinds: kinds } : {}) });
    setSending(false);
    setChecking(false);
    if (result.ok) {
      setOpen(false);
      setThanks(true);
      setNote('');
      setKinds([]);
      setWithdrawn(false);
      setReloads(n => n + 1);
      return;
    }
    setProblem(result.reason === 'duplicate' ? 'duplicate' : result.reason === 'personal-details' ? 'personal-details' : result.reason === 'bad-day' ? 'need-day' : 'failed');
  }

  async function withdraw(id: string) {
    if (!backend) return;
    if (asking !== id) { setAsking(id); return; }
    setAsking(null);
    const result = await backend.withdrawOfficeReport(id);
    if (!result.ok) { setProblem('failed'); return; }
    setThanks(false);
    setWithdrawn(true);
    setReloads(n => n + 1);
  }

  const day_ = (value: string) => new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  const serviceName = (id: ReportService) => findProcedure(id)?.title[language] ?? id;
  const patterns = recent ? papers.filter(item => !here || item.officeId === here) : [];
  const ownRecent = recent ? mine.filter(item => (!here || item.officeId === here) && item.visitDay >= daysBefore(today, 13)) : [];

  const problemText = problem === 'duplicate' ? t.duplicate : problem === 'personal-details' ? t.personal : problem === 'need-day' ? t.needDay : problem === 'failed' ? t.failedSend : '';

  return (
    <section className="office-reports" aria-labelledby={`${uid}-title`}>
      <h3 id={`${uid}-title`}>{t.title}</h3>
      {state.status === 'loading' && backend && <p className="hint" role="status">{t.loading}</p>}
      {state.status === 'failed' && <p className="hint">{t.failed}</p>}
      {(!backend || (state.status === 'ready' && summaries.length === 0)) && <p className="gap">{t.empty}</p>}

      {summaries.length > 0 && (
        <ul className="office-list">
          {summaries.map(s => (
            <li key={s.officeId}>
              <p className="office-line">
                <b>{officeName(s.officeId)}</b> · {t.visits(s.reports)} · {t.usually.replace('{band}', t.waits[s.usualWait])} · {t.extra.replace('{x}', numbers.format(s.extraAsked)).replace('{n}', numbers.format(s.reports))}
              </p>
              {recent && <p className="hint">{t.range.replace('{n}', numbers.format(s.reports)).replace('{from}', day_(s.firstDay)).replace('{to}', day_(s.latestDay))}</p>}
              {s.notes.map(n => (
                <div key={n.id} className="office-note">
                  <p dir="auto">{n.note}</p>
                  <ReportButton language={language} backend={backend} signedIn={signedIn} targetType="office-note" targetId={n.id} onSignIn={onSignIn} />
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
      <p className="hint">{t.label}</p>
      {patterns.length > 0 && (
        <div className="notice">
          <ul>
            {patterns.map(item => (
              <li key={`${item.officeId}-${item.serviceId}-${item.kind}`}>
                {!here && <b>{officeName(item.officeId)} · </b>}
                {t.pattern.replace('{kind}', t.kinds[item.kind]).replace('{service}', serviceName(item.serviceId)).replace('{n}', numbers.format(item.people)).replace('{from}', day_(item.firstDay)).replace('{to}', day_(item.lastDay))}
              </li>
            ))}
          </ul>
          <p>{t.patternNote}</p>
        </div>
      )}
      {ownRecent.length > 0 && (
        <div>
          <p><b>{t.mine}</b></p>
          {ownRecent.map(item => (
            <div key={item.id} className="office-note">
              <p>{officeName(item.officeId)} · {day_(item.visitDay)} · {t.waits[item.wait]} · {t.outcomes[item.outcome]}</p>
              {asking === item.id && <p role="alert">{t.withdrawAsk}</p>}
              <button type="button" className="link-btn" onClick={() => { void withdraw(item.id); }}>{t.withdraw}</button>
              {asking === item.id && <button type="button" className="link-btn" onClick={() => setAsking(null)}>{t.keep}</button>}
            </div>
          ))}
        </div>
      )}
      {withdrawn && <p className="notice" role="status">{t.withdrawn}</p>}
      {thanks && <p className="notice" role="status">{t.thanks}</p>}

      {!signedIn && <div className="actions"><button type="button" className="btn ghost" onClick={onSignIn}>{t.tellSignedOut}</button></div>}
      {signedIn && backend && !open && <div className="actions"><button type="button" className="btn ghost" onClick={() => { setOpen(true); setThanks(false); setProblem(null); }}>{t.tell}</button></div>}

      {signedIn && backend && open && (
        <form className="office-form" onSubmit={send} aria-label={t.formTitle}>
          {checking ? (
            <div className="notice">
              <p><b>{t.checkTitle}</b></p>
              <ul>
                <li>{officeName(officeId)} · {day_(visitDay() ?? today)}</li>
                <li>{serviceId ? serviceName(serviceId) : t.serviceOther}</li>
                <li>{t.wait} {t.waits[wait]}</li>
                <li>{t.papers} {extraPapers ? [t.yes, ...kinds.map(kind => t.kinds[kind])].join(', ') : t.no}</li>
                <li>{t.outcomes[outcome]}</li>
                {note.trim() && <li dir="auto">{note.trim()}</li>}
              </ul>
              <button type="button" className="link-btn" onClick={() => setChecking(false)}>{t.change}</button>
            </div>
          ) : (
          <>
          <div className="field">
            <label htmlFor={`${uid}-office`}>{t.office}</label>
            <select id={`${uid}-office`} value={officeId} onChange={e => setOfficeId(e.target.value as OfficeId)}>
              {OFFICES.map(o => <option key={o.id} value={o.id}>{o.name[language]}</option>)}
            </select>
          </div>
          {recent && (
            <div className="field">
              <label htmlFor={`${uid}-service`}>{t.service}</label>
              <select id={`${uid}-service`} value={serviceId} onChange={e => setServiceId(e.target.value as ReportService | '')}>
                <option value="">{t.serviceOther}</option>
                {PILOT_SERVICES.map(id => <option key={id} value={id}>{serviceName(id)}</option>)}
              </select>
            </div>
          )}
          <fieldset className="display-choice">
            <legend>{t.day}</legend>
            {(['today', 'yesterday', 'earlier'] as Day[]).map(value => (
              <label key={value} className="check-line"><input type="radio" name={`${uid}-day`} checked={day === value} onChange={() => setDay(value)} />{t[value]}</label>
            ))}
            {day === 'earlier' && (
              <div className="field">
                <label htmlFor={`${uid}-date`}>{t.earlierDate}</label>
                <input id={`${uid}-date`} type="date" aria-invalid={problem === 'need-day' || undefined} aria-describedby={problem === 'need-day' ? `${uid}-problem` : undefined} min={daysBefore(today, 6)} max={daysBefore(today, 2)} value={earlierDate} onChange={e => setEarlierDate(e.target.value)} />
              </div>
            )}
          </fieldset>
          <fieldset className="display-choice">
            <legend>{t.wait}</legend>
            {WAIT_ORDER.map(value => (
              <label key={value} className="check-line"><input type="radio" name={`${uid}-wait`} checked={wait === value} onChange={() => setWait(value)} />{t.waits[value]}</label>
            ))}
          </fieldset>
          <fieldset className="display-choice">
            <legend>{t.papers}</legend>
            <label className="check-line"><input type="radio" name={`${uid}-papers`} checked={extraPapers} onChange={() => setExtraPapers(true)} />{t.yes}</label>
            <label className="check-line"><input type="radio" name={`${uid}-papers`} checked={!extraPapers} onChange={() => setExtraPapers(false)} />{t.no}</label>
          </fieldset>
          {recent && extraPapers && (
            <fieldset className="display-choice">
              <legend>{t.paperKinds}</legend>
              {PAPER_KINDS.map(kind => (
                <label key={kind} className="check-line"><input type="checkbox" checked={kinds.includes(kind)} onChange={e => setKinds(current => (e.target.checked ? [...current, kind] : current.filter(item => item !== kind)))} />{t.kinds[kind]}</label>
              ))}
            </fieldset>
          )}
          <fieldset className="display-choice">
            <legend>{t.outcome}</legend>
            {OUTCOMES.map(value => (
              <label key={value} className="check-line"><input type="radio" name={`${uid}-outcome`} checked={outcome === value} onChange={() => setOutcome(value)} />{t.outcomes[value]}</label>
            ))}
          </fieldset>
          <div className="field">
            <label htmlFor={`${uid}-note`}>{t.note}</label>
            <textarea id={`${uid}-note`} rows={2} maxLength={NOTE_MAX} dir="auto" value={note} onChange={e => setNote(e.target.value)} aria-describedby={`${uid}-hint`} />
            <p id={`${uid}-hint`} className="hint">{t.noteHint}</p>
          </div>
          </>
          )}
          {problem && <p id={`${uid}-problem`} className="error" role="alert">{problemText}</p>}
          <div className="actions">
            <button type="submit" className="btn" disabled={sending}>{sending ? t.sending : recent && !checking ? t.check : t.send}</button>
            <button type="button" className="link-btn" onClick={() => { setOpen(false); setChecking(false); }}>{t.cancel}</button>
          </div>
        </form>
      )}
    </section>
  );
}
