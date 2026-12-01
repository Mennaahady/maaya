'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { getDirection, type Language } from '@/lib/i18n/direction';
import { catalog, findProcedure } from '@/lib/procedures/catalog';
import { evaluate, matchProcedures } from '@/lib/procedures/evaluate';
import type { Answers, Evaluation, Source } from '@/lib/procedures/types';
import { copy } from './home-copy';
import { AiDot } from './ahwa/ai-dot';
import { Icon, type IconName } from './ahwa/icons';
import { Road, type Stop } from './ahwa/road';
import { Sunrise } from './ahwa/sunrise';
import { ShareFlow, type ShareStage } from './share-flow';
import { StepCheckIn } from './step-checkin';
import { PlacesView } from './places-view';
import { AgentPanel } from './agent-panel';
import { AUDIENCES, loadAudience, saveAudience, type Audience } from '@/lib/audience/audience';
import { deviceStore, loadJourney, saveJourney as storeJourney, type Journey } from '@/lib/journey/storage';
import { emptyDraft, type ShareDraft } from '@/lib/share/draft';

type View = 'home' | 'help' | 'share' | 'explore' | 'journeys' | 'places';
const OTHER = 'other';

export default function HomeScreen() {
  const [language, setLanguage] = useState<Language>('en');
  const [view, setView] = useState<View>('home');
  const [question, setQuestion] = useState('');
  const [selected, setSelected] = useState<string>(catalog[0].id);
  const [answers, setAnswers] = useState<Answers>({});
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [draft, setDraft] = useState<ShareDraft>(emptyDraft);
  const [shareStage, setShareStage] = useState<ShareStage>('write');
  const [journey, setJourney] = useState<Journey | null>(null);
  const [audience, setAudience] = useState<Audience | null>(null);
  const deviceLoaded = useRef(false);
  const firstRender = useRef(true);
  const t = copy[language];
  const dir = getDirection(language);
  const numbers = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en');
  const saved = journey ? findProcedure(journey.procedureId) : null;
  const checked = journey?.checked ?? [];
  const done = checked.filter(Boolean).length;
  const hereIndex = checked.findIndex(value => !value);
  const selectedProcedure = findProcedure(selected);
  const unmatched = question.trim() !== '' && matchProcedures(catalog, question, language).length === 0;

  // Source dates are stored as ISO days. They are shown in the reader's language and numerals.
  const formatDate = (value: string) => {
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed);
  };

  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = dir; }, [language, dir]);

  // The journey and the audience choice live on this device. They are read after the first render so the server and browser render the same page.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setJourney(loadJourney(deviceStore()));
    setAudience(loadAudience(deviceStore()));
    /* eslint-enable react-hooks/set-state-in-effect */
    deviceLoaded.current = true;
  }, []);
  useEffect(() => {
    if (deviceLoaded.current) storeJourney(deviceStore(), journey);
  }, [journey]);
  useEffect(() => {
    if (deviceLoaded.current) saveAudience(deviceStore(), audience);
  }, [audience]);

  // Move focus to the new view's heading so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    document.getElementById('view-title')?.focus();
  }, [view]);

  function openView(next: View) {
    if (next === 'help') {
      const matches = matchProcedures(catalog, question, language);
      setSelected(matches[0]?.id ?? (question.trim() ? OTHER : catalog[0].id));
    }
    setView(next);
    setEvaluation(null);
  }

  function choose(id: string) {
    setSelected(id);
    setEvaluation(null);
  }

  function startWith(text: string) {
    setQuestion(text);
    document.getElementById('question')?.focus();
  }

  function saveJourney(procedureId: string, stepCount: number) {
    setJourney(current => (current?.procedureId === procedureId ? current : { procedureId, checked: Array(stepCount).fill(false), checkIns: {} }));
  }

  const nav: { id: View; icon: IconName; label: string; name: string }[] = [
    { id: 'home', icon: 'home', label: t.home, name: t.home },
    { id: 'explore', icon: 'explore', label: t.navExplore, name: t.explore },
    { id: 'help', icon: 'home', label: t.assistant, name: `${t.assistant} — ${t.get}` },
    { id: 'share', icon: 'share', label: t.navShare, name: t.share },
    { id: 'journeys', icon: 'journeys', label: t.journeys, name: t.journeys },
  ];

  const stateOf = (index: number): Stop['state'] => (checked[index] ? 'done' : index === hereIndex ? 'here' : 'todo');
  const money = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 });
  const dot = <span className="stop-dot" aria-hidden="true" />;
  const sourceLine = (source: Source) => (
    <p className="source-line" key={source.id}>
      <span dir={language === 'ar' ? 'rtl' : 'ltr'}>{source.title[language]}</span>
      <span dir={language === 'ar' ? 'rtl' : 'ltr'}>{source.publisher[language]}</span>
      <span>{t.checked} {formatDate(source.checkedAt)}</span>
      <span>{source.publishedDate ? `${t.published} ${formatDate(source.publishedDate)}` : t.noPublishedDate}</span>
      <a href={source.url} target="_blank" rel="noreferrer">{t.source}</a>
    </p>
  );

  const roadStops: Stop[] = saved
    ? saved.steps.map((step, index) => ({
        key: `home-${step.id}`,
        state: stateOf(index),
        content: (<>{dot}<p className="stop-text">{checked[index] && <span className="sr-only">{t.completed}: </span>}{step.text[language]}</p></>),
      }))
    : [
        { key: 'start', state: 'here', content: (<>{dot}<p className="stop-text"><strong>{t.roadHere}</strong> {t.roadStart}</p></>) },
        { key: 'next', state: 'todo', content: (<>{dot}<p className="stop-text muted">{t.roadEmpty}</p></>) },
      ];

  const assistant = (
    <section className="assistant" aria-label={t.assistant}>
      <div className="voice"><AiDot state="idle" /><b>{t.assistant}</b><span className="note-tag">{t.aiTag}</span></div>
      <p className="say">{t.selectType}</p>
      {unmatched && <p className="on-dark-note">{t.noMatch}</p>}
      <div className="options" role="radiogroup" aria-label={t.selectType}>
        {catalog.map(procedure => (
          <label key={procedure.id} className={selected === procedure.id ? 'option selected' : 'option'}>
            <input type="radio" name="procedure" checked={selected === procedure.id} onChange={() => choose(procedure.id)} />{procedure.title[language]}
          </label>
        ))}
        <label className={selected === OTHER ? 'option selected' : 'option'}>
          <input type="radio" name="procedure" checked={selected === OTHER} onChange={() => choose(OTHER)} />{t.otherType}
        </label>
      </div>
      {selectedProcedure?.questions.map(q => (
        <label className="check-line" key={q.id}>
          <input type="checkbox" checked={answers[q.id] === true} onChange={e => setAnswers(current => ({ ...current, [q.id]: e.target.checked }))} />{q.label[language]}
        </label>
      ))}
      <button type="button" className="btn on-dark" onClick={() => setEvaluation(evaluate(selectedProcedure, answers, new Date(), audience))}>{t.continue}<Icon name="arrow" mirror /></button>
    </section>
  );

  const sourcePanel = (result: Evaluation) => {
    if (result.status === 'not-covered') {
      return (
        <section className="source" aria-labelledby="source-title">
          <h3 id="source-title">{t.verifiable}</h3>
          <p>{t.notCovered}</p>
          <button type="button" className="btn ghost" onClick={() => openView('share')}>{t.share}<Icon name="arrow" mirror /></button>
        </section>
      );
    }
    const procedure = result.procedure;
    return (
      <section className="source" aria-labelledby="source-title">
        <h3 id="source-title">{result.status === 'supported' ? t.official : t.verifiable}</h3>
        {result.status === 'supported' && (
          <>
            <p className="proc">{procedure.title[language]}</p>
            <ol>{result.steps.map(step => <li key={step.id}>{step.text[language]}</li>)}</ol>
            <div className="fees">
              <h4>{t.feesTitle}</h4>
              {procedure.fees.length > 0
                ? <ul>{procedure.fees.map(fee => <li key={fee.id}><b>{money.format(fee.amountEgp)}</b> {fee.label[language]}{fee.unit ? ` · ${fee.unit[language]}` : ''}</li>)}</ul>
                : <p className="muted">{t.feeNone}</p>}
            </div>
          </>
        )}
        {result.status === 'other-audience' && (
          <>
            <p>{t.otherAudience.replace('{audience}', t.audienceNames[result.audience])}</p>
            <p className="muted">{procedure.sources[0].scope[language]}</p>
          </>
        )}
        {result.status === 'out-of-scope' && (
          <>
            <p>{procedure.sources[0].scope[language]}</p>
            <p className="muted">{t.notConfirmed} {result.unmet.map(q => q.label[language]).join(', ')}</p>
          </>
        )}
        {result.status === 'stale' && <p>{t.stale.replace('{date}', formatDate(result.staleSources[0].checkedAt))}</p>}
        {result.sources.map(sourceLine)}
        {result.status === 'supported' && <button type="button" className="btn" onClick={() => saveJourney(procedure.id, result.steps.length)}>{t.journeys} +</button>}
        {result.status === 'supported' && journey?.procedureId === procedure.id && <p className="notice" role="status">{t.saved}</p>}
        <p className="notice">{t.concept}</p>
      </section>
    );
  };

  const agentStop = { key: 'agent', state: 'todo' as const, content: (<>{dot}<AgentPanel language={language} audience={audience} initialQuestion={question} /></>) };

  const helpStops: Stop[] = [
    { key: 'ask', state: evaluation ? 'done' : 'here', content: (<>{dot}{assistant}</>) },
    ...(evaluation
      ? [
          { key: 'source', state: 'here' as const, content: (<>{dot}{sourcePanel(evaluation)}</>) },
          agentStop,
          {
            key: 'people',
            state: 'todo' as const,
            content: (
              <>
                {dot}
                <section className="people" aria-labelledby="people-title">
                  <h3 id="people-title">{t.whatPeopleSay}</h3>
                  <p className="gap">{t.empty}</p>
                  <p className="gap small-gap">{t.noCosts}</p>
                </section>
              </>
            ),
          },
        ]
      : [agentStop, { key: 'next', state: 'todo' as const, content: (<>{dot}<p className="stop-text muted">{t.helpNext}</p></>) }]),
  ];

  return (
    <main className="app" lang={language} dir={dir}>
      <div className="chrome">
        <header className="topbar">
          <a className="brand" href="#content" onClick={e => { e.preventDefault(); openView('home'); }} aria-label={t.mainAction}>
            {/* Temporary text lockup: the approved M mark plus a typeset wordmark, until the final wordmark is drawn. */}
            <span className="lockup" aria-hidden="true">
              <Image className="lockup-mark" src="/maaya-mark.webp" alt="" width={225} height={175} priority />
              <span className="lockup-text"><b>ma’aya<i>.</i></b><span lang="ar">معايا</span></span>
            </span>
          </a>
          <label className="language-picker">
            <span className="sr-only">{t.language}</span>
            <select aria-label={t.language} value={language} onChange={e => setLanguage(e.target.value as Language)}>
              <option value="en">EN</option><option value="ar">عربي</option>
            </select>
          </label>
        </header>
        <nav className="tabbar" aria-label={t.navLabel}>
          {nav.map(item => (
            <button key={item.id} type="button" className={item.id === 'help' ? 'tab is-agent' : 'tab'} aria-label={item.name} aria-current={view === item.id ? 'page' : undefined} onClick={() => openView(item.id)}>
              <span className="tab-icon">
                {item.id === 'help'
                  ? <Image className="agent-mark" src="/maaya-mark.webp" alt="" width={225} height={175} />
                  : <Icon name={item.icon} mirror={item.id === 'explore' || item.id === 'share' || item.id === 'journeys'} />}
              </span>
              <span className="tab-label" aria-hidden="true">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="stage" id="content">
        {view === 'home' && (
          <div className="view home" aria-live="polite">
            <section className="hero">
              <div className="hero-copy">
                <Sunrise />
                <h1 id="view-title" tabIndex={-1}>{t.title}</h1>
                <p className="lede">{t.intro}</p>
              </div>
              <form className="ask" onSubmit={e => { e.preventDefault(); openView('help'); }}>
                <div className="voice"><AiDot /><b>{t.assistant}</b><span className="note-tag">{t.aiTag}</span></div>
                <label htmlFor="question">{t.ask}</label>
                <textarea id="question" rows={2} maxLength={500} value={question} onChange={e => setQuestion(e.target.value)} placeholder={t.placeholder} />
                <div className="ask-foot">
                  <span className="privacy">{t.privacy}</span>
                  <button className="btn" type="submit">{t.go}<Icon name="arrow" mirror /></button>
                </div>
              </form>
              <div className="tiles" aria-hidden="true" />
            </section>

            <fieldset className="kinds audience">
              <legend>{t.audienceTitle}</legend>
              <div className="chips">
                {AUDIENCES.map(id => (
                  <label key={id} className={audience === id ? 'chip on' : 'chip'}>
                    <input type="radio" name="audience" checked={audience === id} onChange={() => setAudience(id)} />{t.audienceLabels[id]}
                  </label>
                ))}
              </div>
              <p className="hint">{t.audienceHint}</p>
            </fieldset>

            <section className="starts" aria-labelledby="starts-title">
              <h2 id="starts-title">{audience === 'tourist' ? t.startsTitleVisit : t.startsTitle}</h2>
              <ul>
                {t.starts[audience ?? 'expat'].map(text => (
                  <li key={text}><button type="button" className="start-row" onClick={() => startWith(text)}><span>{text}</span><Icon name="arrow" mirror /></button></li>
                ))}
              </ul>
            </section>

            <section className="places-entry" aria-labelledby="places-entry-title">
              <h2 id="places-entry-title">{t.placesEntry}</h2>
              <p className="muted">{t.placesEntryHint}</p>
              <button type="button" className="btn ghost" onClick={() => openView('places')}>{t.placesEntry}<Icon name="arrow" mirror /></button>
            </section>

            <section className="road-section" aria-labelledby="road-title">
              <h2 id="road-title">{t.roadTitle}</h2>
              <Road stops={roadStops} label={t.roadTitle} />
              {saved && <button type="button" className="btn ghost" onClick={() => openView('journeys')}>{t.pickUp}<Icon name="arrow" mirror /></button>}
            </section>

            <aside className="people" aria-labelledby="home-people-title">
              <h2 id="home-people-title">{t.whatPeopleSay}</h2>
              <p className="gap">{t.empty}</p>
            </aside>

            <aside className="partner" aria-labelledby="partner-title">
              <div className="partner-head"><h2 id="partner-title">{t.partner}</h2><span className="paid-flag">{t.sponsored}</span></div>
              <p>{t.partnerEmpty}</p>
            </aside>
          </div>
        )}

        {view === 'help' && (
          <div className="view help" aria-live="polite">
            <h2 id="view-title" tabIndex={-1} className="view-title">{t.resultTitle}</h2>
            {question && <p className="you"><span>{t.youAsked}</span>{question}</p>}
            <Road stops={helpStops} label={t.resultTitle} animate={Boolean(evaluation)} />
          </div>
        )}

        {view === 'share' && (
          <div className="view share">
            <h2 id="view-title" tabIndex={-1} className="view-title">{t.share}</h2>
            <p className="lede dark">{t.sharePrompt}</p>
            <ShareFlow language={language} t={t} draft={draft} onDraft={setDraft} stage={shareStage} onStage={setShareStage} />
          </div>
        )}

        {view === 'explore' && (
          <div className="view explore">
            <h2 id="view-title" tabIndex={-1} className="view-title">{t.learnTitle}</h2>
            <section className="people community-block" aria-labelledby="explore-people-title">
              <h3 id="explore-people-title">{t.whatPeopleSay}</h3>
              <p className="gap">{t.empty}</p>
            </section>
            <div className="how">
              <h3>{t.howTitle}</h3>
              <p>{t.howBody}</p>
              <div className="how-demo" aria-hidden="true"><span>{t.reactSame}</span><span>{t.reactDiff}</span></div>
            </div>
          </div>
        )}

        {view === 'places' && <PlacesView language={language} audience={audience} onBack={() => openView('home')} />}

        {view === 'journeys' && (
          <div className="view journeys">
            <h2 id="view-title" tabIndex={-1} className="view-title">{t.checklist}</h2>
            <p className="notice">{t.savedHere}</p>
            {saved && <button type="button" className="btn ghost" onClick={() => setJourney(null)}>{t.clearJourney}</button>}
            {saved ? (
              <>
                <p className="progress">{numbers.format(done)} / {numbers.format(checked.length)}</p>
                <Road
                  label={t.checklist}
                  stops={saved.steps.map((step, index) => ({
                    key: `step-${step.id}`,
                    state: stateOf(index),
                    content: (
                      <>
                        <label className="step">
                          <input className="stop-dot" type="checkbox" checked={checked[index] === true} onChange={e => setJourney(current => (current ? { ...current, checked: current.checked.map((value, i) => (i === index ? e.target.checked : value)) } : current))} />
                          <span className="stop-text"><b>{numbers.format(index + 1)}</b> {step.text[language]}</span>
                        </label>
                        {checked[index] === true && (
                          <StepCheckIn
                            language={language}
                            t={t}
                            stepId={step.id}
                            checkIn={journey?.checkIns[step.id]}
                            onChange={next => setJourney(current => (current ? { ...current, checkIns: { ...current.checkIns, [step.id]: next } } : current))}
                          />
                        )}
                      </>
                    ),
                  }))}
                />
              </>
            ) : (
              <div className="empty">
                <Road label={t.roadTitle} stops={roadStops} />
                <p className="muted">{t.journeyEmpty}</p>
                <button type="button" className="btn" onClick={() => openView('help')}>{t.get}<Icon name="arrow" mirror /></button>
              </div>
            )}
          </div>
        )}

        <footer className="site-footer"><span>{t.footer}</span><span>{t.privacyLabel}</span></footer>
      </div>
    </main>
  );
}
