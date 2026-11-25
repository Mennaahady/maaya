'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { getDirection, type Language } from '@/lib/i18n/direction';
import { getRemotePoaGuidance, type GuidanceResult } from '@/lib/guidance/remote-poa';
import { copy } from './home-copy';
import { AiDot } from './ahwa/ai-dot';
import { Icon, type IconName } from './ahwa/icons';
import { Road, type Stop } from './ahwa/road';
import { Sunrise } from './ahwa/sunrise';

type View = 'home' | 'help' | 'share' | 'explore' | 'journeys';

export default function HomeScreen() {
  const [language, setLanguage] = useState<Language>('en');
  const [view, setView] = useState<View>('home');
  const [question, setQuestion] = useState('');
  const [poaType, setPoaType] = useState<'cases' | 'other'>('cases');
  const [citizen, setCitizen] = useState(true);
  const [guidance, setGuidance] = useState<GuidanceResult | null>(null);
  const [story, setStory] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [checked, setChecked] = useState<boolean[]>([false, false, false, false]);
  const [journeySaved, setJourneySaved] = useState(false);
  const firstRender = useRef(true);
  const t = copy[language];
  const dir = getDirection(language);
  const journeyGuidance = getRemotePoaGuidance({ citizen: true, poaType: 'cases' });
  const numbers = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en');
  const done = checked.filter(Boolean).length;
  const hereIndex = checked.findIndex(value => !value);

  // Source dates are stored in English. In Arabic they are shown in Arabic month names and numerals.
  const formatDate = (value: string) => {
    if (language !== 'ar') return value;
    const parsed = new Date(`${value} 12:00 UTC`);
    return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed);
  };

  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = dir; }, [language, dir]);

  // Move focus to the new view's heading so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    document.getElementById('view-title')?.focus();
  }, [view]);

  function openView(next: View) {
    setView(next);
    setGuidance(null);
    setSubmitted(false);
  }

  function startWith(text: string) {
    setQuestion(text);
    document.getElementById('question')?.focus();
  }

  const nav: { id: View; icon: IconName; label: string; name: string }[] = [
    { id: 'home', icon: 'home', label: t.home, name: t.home },
    { id: 'explore', icon: 'explore', label: t.navExplore, name: t.explore },
    { id: 'help', icon: 'help', label: t.assistant, name: `${t.assistant} — ${t.get}` },
    { id: 'share', icon: 'plus', label: t.navShare, name: t.share },
    { id: 'journeys', icon: 'journeys', label: t.journeys, name: t.journeys },
  ];

  const steps = guidance?.status === 'supported' ? (language === 'en' ? guidance.steps : t.poaSteps) : [];
  const enSteps = journeyGuidance.status === 'supported' ? journeyGuidance.steps : [];
  const stepText = (index: number) => (language === 'en' ? enSteps[index] : t.poaSteps[index]);
  const stateOf = (index: number): Stop['state'] => (checked[index] ? 'done' : index === hereIndex ? 'here' : 'todo');
  const dot = <span className="stop-dot" aria-hidden="true" />;

  const roadStops: Stop[] = journeySaved
    ? t.poaSteps.map((_, index) => ({
        key: `home-${index}`,
        state: stateOf(index),
        content: (<>{dot}<p className="stop-text">{checked[index] && <span className="sr-only">{t.completed}: </span>}{stepText(index)}</p></>),
      }))
    : [
        { key: 'start', state: 'here', content: (<>{dot}<p className="stop-text"><strong>{t.roadHere}</strong> {t.roadStart}</p></>) },
        { key: 'next', state: 'todo', content: (<>{dot}<p className="stop-text muted">{t.roadEmpty}</p></>) },
      ];

  const assistant = (
    <section className="assistant" aria-label={t.assistant}>
      <div className="voice"><AiDot state="idle" /><b>{t.assistant}</b><span className="note-tag">{t.aiTag}</span></div>
      <p className="say">{t.selectType}</p>
      <div className="options">
        <label className={poaType === 'cases' ? 'option selected' : 'option'}><input type="radio" name="poa" checked={poaType === 'cases'} onChange={() => setPoaType('cases')} />{t.caseType}</label>
        <label className={poaType === 'other' ? 'option selected' : 'option'}><input type="radio" name="poa" checked={poaType === 'other'} onChange={() => setPoaType('other')} />{t.otherType}</label>
      </div>
      <label className="check-line"><input type="checkbox" checked={citizen} onChange={e => setCitizen(e.target.checked)} />{t.citizen}</label>
      <button type="button" className="btn on-dark" onClick={() => setGuidance(getRemotePoaGuidance({ citizen, poaType }))}>{t.continue}<Icon name="arrow" mirror /></button>
    </section>
  );

  const helpStops: Stop[] = [
    { key: 'ask', state: guidance ? 'done' : 'here', content: (<>{dot}{assistant}</>) },
    ...(guidance
      ? [
          {
            key: 'source',
            state: 'here' as const,
            content: (
              <>
                {dot}
                <section className="source" aria-labelledby="source-title">
                  <h3 id="source-title">{guidance.status === 'supported' ? t.official : t.verifiable}</h3>
                  {guidance.status === 'supported'
                    ? <><p className="proc">{language === 'en' ? guidance.title : t.poaTitle}</p><ol>{steps.map(step => <li key={step}>{step}</li>)}</ol></>
                    : <p>{language === 'en' ? guidance.message : t.limitation}</p>}
                  <p className="source-line">
                    <span dir={language === 'ar' ? 'rtl' : 'ltr'}>{language === 'en' ? guidance.source.title : t.poaSource}</span>
                    <span>{t.checked} {formatDate(guidance.source.checkedAt)}</span>
                    <span>{t.published} {formatDate(guidance.source.publishedDate)}</span>
                    <a href={guidance.source.url} target="_blank" rel="noreferrer">{t.source}</a>
                  </p>
                  {guidance.status === 'supported' && <button type="button" className="btn" onClick={() => setJourneySaved(true)}>{t.journeys} +</button>}
                  {journeySaved && <p className="notice" role="status">{t.saved}</p>}
                  <p className="notice">{t.concept}</p>
                </section>
              </>
            ),
          },
          {
            key: 'people',
            state: 'todo' as const,
            content: (
              <>
                {dot}
                <section className="people" aria-labelledby="people-title">
                  <h3 id="people-title">{t.whatPeopleSay}</h3>
                  <p className="gap">{t.empty}</p>
                </section>
              </>
            ),
          },
        ]
      : [{ key: 'next', state: 'todo' as const, content: (<>{dot}<p className="stop-text muted">{t.helpNext}</p></>) }]),
  ];

  return (
    <main className="app" lang={language} dir={dir}>
      <div className="chrome">
        <header className="topbar">
          <a className="brand" href="#content" onClick={e => { e.preventDefault(); openView('home'); }} aria-label={t.mainAction}>
            <Image className="brand-logo" src="/mashya-lockup.webp" alt="Mashya ماشية" width={190} height={64} priority />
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
                  ? <Image className="agent-mark" src="/mashya-mark.webp" alt="" width={225} height={175} />
                  : <Icon name={item.icon} />}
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

            <section className="starts" aria-labelledby="starts-title">
              <h2 id="starts-title">{t.startsTitle}</h2>
              <ul>
                {t.starts.map(text => (
                  <li key={text}><button type="button" className="start-row" onClick={() => startWith(text)}><span>{text}</span><Icon name="arrow" mirror /></button></li>
                ))}
              </ul>
            </section>

            <section className="road-section" aria-labelledby="road-title">
              <h2 id="road-title">{t.roadTitle}</h2>
              <Road stops={roadStops} label={t.roadTitle} />
              {journeySaved && <button type="button" className="btn ghost" onClick={() => openView('journeys')}>{t.pickUp}<Icon name="arrow" mirror /></button>}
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
            <Road stops={helpStops} label={t.resultTitle} animate={Boolean(guidance)} />
          </div>
        )}

        {view === 'share' && (
          <div className="view share">
            <h2 id="view-title" tabIndex={-1} className="view-title">{t.shareTitle}</h2>
            <p className="lede dark">{t.sharePrompt}</p>
            {!submitted ? (
              <form className="write" onSubmit={e => { e.preventDefault(); setSubmitted(true); }}>
                <label className="sr-only" htmlFor="story">{t.shareTitle}</label>
                <textarea id="story" rows={6} value={story} onChange={e => setStory(e.target.value)} placeholder={t.placeholder} />
                <label className="check-line"><input type="checkbox" required />{t.consent}</label>
                <button className="btn" type="submit">{t.review}<Icon name="arrow" mirror /></button>
              </form>
            ) : (
              <section className="people draft" aria-labelledby="draft-title">
                <h3 id="draft-title">{t.draftTitle}</h3>
                {story && <p className="quote">{story}</p>}
                <p className="notice" role="status">{t.pending}</p>
                <button type="button" className="btn ghost" onClick={() => setSubmitted(false)}>{t.edit}</button>
              </section>
            )}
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

        {view === 'journeys' && (
          <div className="view journeys">
            <h2 id="view-title" tabIndex={-1} className="view-title">{t.checklist}</h2>
            <p className="notice">{t.savedHere}</p>
            {journeySaved && journeyGuidance.status === 'supported' ? (
              <>
                <p className="progress">{numbers.format(done)} / {numbers.format(checked.length)}</p>
                <Road
                  label={t.checklist}
                  stops={enSteps.map((_, index) => ({
                    key: `step-${index}`,
                    state: stateOf(index),
                    content: (
                      <label className="step">
                        <input className="stop-dot" type="checkbox" checked={checked[index]} onChange={e => setChecked(current => current.map((value, i) => i === index ? e.target.checked : value))} />
                        <span className="stop-text"><b>{numbers.format(index + 1)}</b> {stepText(index)}</span>
                      </label>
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
