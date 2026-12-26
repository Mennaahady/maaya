'use client';

import { useId, useState } from 'react';
import type { Language } from '@/shared/i18n/direction';
import { alertTimes, CATEGORIES, DEFAULT_LEADS, DEFAULT_TIME, parseLeads, type Category, type ExpiryItem } from '@/features/reminders/expiry';
import { expiryCopy } from './expiry-copy';
import type { Expiry } from './use-expiry';

type Props = { language: Language; expiry: Expiry; /** The checklist a tap on an alert should open. */ journeyId?: string };

/** Dates the person typed, with when they will be reminded. "Scheduled" only for what the phone confirms. */
export function ExpiryReminders({ language, expiry, journeyId }: Props) {
  const t = expiryCopy[language];
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | undefined>();
  const [asking, setAsking] = useState<string | null>(null);
  const [category, setCategory] = useState<Category>('passport');
  const [date, setDate] = useState('');
  const [time, setTime] = useState(DEFAULT_TIME);
  const [leadText, setLeadText] = useState(DEFAULT_LEADS.join(', '));
  const locale = language === 'ar' ? 'ar-EG' : 'en-GB';
  const day = (value: string) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  const clock = (value: string) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(`2000-01-01T${value}:00Z`));
  const leads = parseLeads(leadText);
  const preview = date && leads.length ? alertTimes({ category, date, time, leads }, new Date()) : [];

  function start(item?: ExpiryItem) {
    setEditing(item?.id);
    setCategory(item?.category ?? 'passport');
    setDate(item?.date ?? '');
    setTime(item?.time ?? DEFAULT_TIME);
    setLeadText((item?.leads ?? DEFAULT_LEADS).join(', '));
    setOpen(true);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!date || !leads.length) return;
    const linked = editing ? expiry.state.items.find(item => item.id === editing)?.journeyId : journeyId;
    void expiry.save({ category, date, time, leads, ...(linked ? { journeyId: linked } : {}) }, editing);
    setOpen(false);
  }

  const about = !expiry.supported ? t.unsupported
    : expiry.alerts.state === 'denied' ? t.denied
      : expiry.alerts.state === 'partial' ? t.partial
        : expiry.alerts.state === 'failed' ? t.failed
          : expiry.alerts.state === 'not-asked' ? t.notAsked : null;

  return (
    <section className="expiry" aria-labelledby={`${uid}-title`}>
      <h2 id={`${uid}-title`}>{t.title}</h2>
      <p className="hint">{t.intro}</p>
      {expiry.state.items.length > 0 && about && <p className="notice" role="status">{about}</p>}
      {expiry.notSaved && <p className="error" role="alert">{t.notSaved}</p>}
      {expiry.state.items.map(item => {
        const alerts = alertTimes(item, new Date());
        return (
          <div key={item.id} className="office-note">
            <p><b>{t.categories[item.category]}</b> · <span>{t.expires.replace('{date}', day(item.date))}</span></p>
            {alerts.length === 0 ? <p className="gap">{new Date(`${item.date}T23:59:59Z`) < new Date() ? t.passed : t.none}</p> : (
              <ul>
                {alerts.map(alert => (
                  <li key={alert.lead}>{day(alert.day)} · {clock(item.time)} {t.cairo} <span className="hint">{expiry.supported && expiry.alerts.scheduled.includes(item.alertIds[String(alert.lead)]) ? t.onPhone : t.listOnly}</span></li>
                ))}
              </ul>
            )}
            {asking === item.id && <p role="alert">{t.removeAsk}</p>}
            <div className="actions">
              <button type="button" className="link-btn" onClick={() => start(item)}>{t.edit}</button>
              <button type="button" className="link-btn" onClick={() => { if (asking !== item.id) { setAsking(item.id); return; } setAsking(null); void expiry.remove(item.id); }}>{t.remove}</button>
              {asking === item.id && <button type="button" className="link-btn" onClick={() => setAsking(null)}>{t.keep}</button>}
            </div>
          </div>
        );
      })}
      {!open && <button type="button" className="btn ghost" onClick={() => start()}>{t.add}</button>}
      {open && (
        <form className="office-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor={`${uid}-what`}>{t.what}</label>
            <select id={`${uid}-what`} value={category} onChange={e => setCategory(e.target.value as Category)}>
              {CATEGORIES.map(value => <option key={value} value={value}>{t.categories[value]}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${uid}-date`}>{t.date}</label>
            <input id={`${uid}-date`} type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor={`${uid}-time`}>{t.time}</label>
            <input id={`${uid}-time`} type="time" value={time} onChange={e => setTime(e.target.value || DEFAULT_TIME)} />
          </div>
          <div className="field">
            <label htmlFor={`${uid}-leads`}>{t.leads}</label>
            <input id={`${uid}-leads`} type="text" inputMode="numeric" value={leadText} aria-describedby={`${uid}-hint`} onChange={e => setLeadText(e.target.value)} />
            <p id={`${uid}-hint`} className="hint">{t.leadsHint}</p>
          </div>
          <div aria-live="polite">
            {!date || !leads.length ? <p className="hint">{t.needDate}</p> : preview.length === 0 ? <p className="gap">{t.none}</p> : (
              <>
                <p><b>{t.upcoming}</b></p>
                <ul>{preview.map(alert => <li key={alert.lead}>{`${day(alert.day)} · ${clock(time)} ${t.cairo}`}</li>)}</ul>
                {preview.length < leads.length && <p className="hint">{t.past}</p>}
              </>
            )}
          </div>
          <div className="actions">
            <button type="submit" className="btn" disabled={!date || !leads.length}>{t.save}</button>
            <button type="button" className="link-btn" onClick={() => setOpen(false)}>{t.cancel}</button>
          </div>
        </form>
      )}
    </section>
  );
}
