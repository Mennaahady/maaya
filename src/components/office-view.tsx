'use client';

import { useId, useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { Language } from '@/shared/i18n/direction';
import { findProcedure } from '@/knowledge/procedures/app-catalog';
import { evaluate } from '@/knowledge/procedures/evaluate';
import { OFFICES, type OfficeId } from '@/features/office-reports/offices';
import { officeFacts, type OfficeFact, type PilotService } from '@/features/offices/office-facts';
import { switches } from '@/shared/switches';
import { CurrentQueuePanel } from './current-queue';
import { LockedSteps } from './locked-steps';
import { officeCopy } from './office-copy';
import { OfficeReportsPanel } from './office-reports-panel';
import { useFullProcedure } from './use-full-procedure';
import { Icon } from './ahwa/icons';

type Common = { language: Language; backend: Backend | null; signedIn: boolean; onSignIn: () => void; backLabel: string; onBack: () => void };

const formatDay = (value: string, language: Language) => new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));

/** All the offices, found by name or district. Nothing asks where the person is. */
export function OfficeList({ language, onOpen, backLabel, onBack }: Common & { onOpen: (office: OfficeId) => void }) {
  const t = officeCopy[language];
  const [wanted, setWanted] = useState('');
  const find = (id: string) => findProcedure(id) ?? null;
  const offices = OFFICES.map(office => ({ office, served: officeFacts(office.id, find).served }))
    .map(({ office, served }) => ({ office, text: served.status === 'official' && !served.locked ? served.text[language] : '' }));
  const needle = wanted.trim().toLocaleLowerCase();
  const shown = offices.filter(({ office, text }) => !needle || `${office.name.en} ${office.name.ar} ${text}`.toLocaleLowerCase().includes(needle));

  return (
    <div className="view offices">
      <button type="button" className="btn ghost" onClick={onBack}>{backLabel}</button>
      <h1 id="view-title" tabIndex={-1} className="view-title">{t.listTitle}</h1>
      <p className="muted">{t.listNote}</p>
      <div className="field">
        <label htmlFor="office-search">{t.search}</label>
        <input id="office-search" type="search" value={wanted} onChange={event => setWanted(event.target.value)} />
      </div>
      {shown.length === 0 && <p className="gap" role="status">{t.noMatch}</p>}
      <ul className="office-index">
        {shown.map(({ office, text }) => (
          <li key={office.id}>
            <button type="button" className="start-row" onClick={() => onOpen(office.id)}><span><b>{office.name[language]}</b>{text && <small dir="auto">{text}</small>}</span><Icon name="arrow" mirror /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One office: what is stated about it, what to prepare, and what people reported. */
export function OfficeView({ language, officeId, backend, signedIn, onSignIn, backLabel, onBack, onOpenService }: Common & { officeId: OfficeId; onOpenService: (service: string) => void }) {
  const t = officeCopy[language];
  const uid = useId();
  const areas = useFullProcedure(findProcedure('passport-offices-cairo') ?? null, backend, signedIn, officeId);
  // The one office with stated hours takes them from the residence guide.
  const hoursGuide = useFullProcedure(officeId === 'abbasiya' ? findProcedure('residence-apply') : null, backend, signedIn, officeId);
  // Someone with Plus on the website reads the whole text; everyone else reads what is in the build.
  const find = (id: string) => (id === 'passport-offices-cairo' ? areas.procedure : id === 'residence-apply' && hoursGuide.procedure ? hoursGuide.procedure : findProcedure(id) ?? null);
  const facts = officeFacts(officeId, find);
  const [chosen, setChosen] = useState<PilotService | null>(null);
  const service = facts.services.find(item => item.id === chosen)?.id ?? facts.services[0]?.id ?? null;
  const guide = useFullProcedure(service ? findProcedure(service) ?? null : null, backend, signedIn, officeId);
  const evaluation = guide.procedure ? evaluate(guide.procedure, Object.fromEntries(guide.procedure.questions.map(question => [question.id, true])), new Date()) : null;

  const source = (fact: OfficeFact) => <p className="source-line">{t.official.replace('{authority}', fact.authority[language]).replace('{date}', formatDay(fact.checkedAt, language))}</p>;
  const expired = (fact: OfficeFact) => <p className="gap">{t.expired.replace('{authority}', fact.authority[language])}</p>;
  const lock = (count: number, state: typeof areas) => count > 0 && <LockedSteps language={language} count={count} state={state.state} signedIn={signedIn} hasFees={false} stale={null} onPlus={backend ? onSignIn : undefined} onRetry={state.retry} />;
  const factLock = (state: typeof areas) => <LockedSteps fact language={language} count={1} state={state.state} signedIn={signedIn} hasFees={false} stale={null} onPlus={backend ? onSignIn : undefined} onRetry={state.retry} />;
  const name = facts.name[language];

  return (
    <div className="view office">
      <button type="button" className="btn ghost" onClick={onBack}>{backLabel}</button>
      <h1 id="view-title" tabIndex={-1} className="view-title">{name}</h1>
      <p className="muted">{t.subtitle}</p>

      <section aria-labelledby={`${uid}-served`}>
        <h2 id={`${uid}-served`}>{t.served}</h2>
        {facts.served.status === 'expired' ? expired(facts.served) : (
          <>
            {facts.served.locked ? factLock(areas) : <p dir="auto">{facts.served.text[language]}</p>}
            {source(facts.served)}
          </>
        )}
      </section>

      <section aria-labelledby={`${uid}-services`}>
        <h2 id={`${uid}-services`}>{t.services}</h2>
        <ul className="office-services">
          {facts.services.map(item => (
            <li key={item.id}>
              <p><b>{findProcedure(item.id)?.title[language]}</b></p>
              {item.fact.status === 'expired' ? expired(item.fact) : <><p>{t.listed}</p>{source(item.fact)}</>}
            </li>
          ))}
          {facts.notStated.map(id => (
            <li key={id}>
              <p><b>{findProcedure(id)?.title[language]}</b></p>
              <p className="gap">{t.notStated}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={`${uid}-hours`}>
        <h2 id={`${uid}-hours`}>{t.hours}</h2>
        {!facts.hours ? <p className="gap">{t.hoursUnknown}</p> : facts.hours.status === 'expired' ? expired(facts.hours) : <>{facts.hours.locked ? factLock(hoursGuide) : <p dir="auto">{facts.hours.text[language]}</p>}{source(facts.hours)}</>}
      </section>

      <section aria-labelledby={`${uid}-place`}>
        <h2 id={`${uid}-place`}>{t.place}</h2>
        <p className="gap">{t.placeUnknown}</p>
        <p><a className="place-go" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`مكتب جوازات ${facts.name.ar} القاهرة`)}`} target="_blank" rel="noreferrer">{t.mapSearch}</a></p>
      </section>

      {service && (
        <section aria-labelledby={`${uid}-prepare`}>
          <h2 id={`${uid}-prepare`}>{t.prepare}</h2>
          <div className="field">
            <label htmlFor={`${uid}-service`}>{t.prepareFor}</label>
            <select id={`${uid}-service`} value={service} onChange={event => setChosen(event.target.value as PilotService)}>
              {facts.services.map(item => <option key={item.id} value={item.id}>{findProcedure(item.id)?.title[language]}</option>)}
            </select>
          </div>
          {evaluation?.status === 'supported' ? (
            <>
              <ol>{evaluation.procedure.steps.filter(step => !step.locked).map(step => <li key={step.id} dir="auto">{step.text[language]}</li>)}</ol>
              {lock(evaluation.procedure.steps.filter(step => step.locked).length, guide)}
              <p className="hint">{t.confirmAtOffice}</p>
              <button type="button" className="btn ghost" onClick={() => onOpenService(service)}>{t.fullGuide}<Icon name="arrow" mirror /></button>
            </>
          ) : evaluation?.status === 'stale' ? <p className="gap">{t.expired.replace('{authority}', evaluation.staleSources[0].publisher[language])}</p> : null}
        </section>
      )}

      {switches().recentReports && backend && <CurrentQueuePanel key={officeId} language={language} officeId={officeId} backend={backend} signedIn={signedIn} onSignIn={onSignIn} />}
      <OfficeReportsPanel language={language} backend={backend} signedIn={signedIn} onSignIn={onSignIn} officeId={officeId} />
    </div>
  );
}
