'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { getDirection, type Language } from '@/lib/i18n/direction';
import { getRemotePoaGuidance, type GuidanceResult } from '@/lib/guidance/remote-poa';
import { copy } from './home-copy';
import { AiDot } from './ahwa/ai-dot';
import { Icon, type IconName } from './ahwa/icons';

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

  // The Mashya agent (the M mark) is the middle button; it opens Get Help.
  const nav: { id: View; icon: IconName; label: string; name: string }[] = [
    { id: 'home', icon: 'home', label: t.home, name: t.home },
    { id: 'explore', icon: 'explore', label: t.navExplore, name: t.explore },
    { id: 'help', icon: 'help', label: t.assistant, name: `${t.assistant} — ${t.get}` },
    { id: 'share', icon: 'plus', label: t.navShare, name: t.share },
    { id: 'journeys', icon: 'journeys', label: t.journeys, name: t.journeys },
  ];

  const steps = guidance?.status === 'supported' ? (language === 'en' ? guidance.steps : t.poaSteps) : [];

  return (
    <main className="app" lang={language} dir={dir}>
      <div className="app-rail">
        <header className="app-top">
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
        <nav className="app-nav" aria-label={t.navLabel}>
          {nav.map(item => (
            <button key={item.id} type="button" className={item.id === 'help' ? 'nav-item is-agent' : 'nav-item'} aria-label={item.name} aria-current={view === item.id ? 'page' : undefined} onClick={() => openView(item.id)}>
              <span className="nav-icon">
                {item.id === 'help'
                  ? <Image className="agent-mark" src="/mashya-mark.webp" alt="" width={225} height={175} />
                  : <Icon name={item.icon} />}
              </span>
              <span className="nav-label" aria-hidden="true">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="app-content" id="content">
        {view === 'home' && (
          <section className="view" aria-live="polite">
            <div>
              <p className="eyebrow"><span className="eyebrow-dot" />{t.demo}</p>
              <h1 id="view-title" tabIndex={-1}>{t.title}</h1>
              <p className="lede">{t.intro}</p>
            </div>
            <form className="ask-card" onSubmit={e => { e.preventDefault(); openView('help'); }}>
              <div className="ask-head"><AiDot /><span>{t.assistant}</span><span className="tag-ai">{t.aiTag}</span></div>
              <label htmlFor="question">{t.ask}</label>
              <textarea id="question" rows={2} maxLength={500} value={question} onChange={e => setQuestion(e.target.value)} placeholder={t.placeholder} />
              <div className="ask-foot"><span className="privacy-note">{t.privacy}</span><button className="btn-primary" type="submit">{t.go}</button></div>
            </form>
            {journeySaved && (
              <button type="button" className="continue-card" onClick={() => openView('journeys')}>
                <small>{t.pickUp}</small>
                <strong>{t.poaTitle}</strong>
                <div className="hair" role="progressbar" aria-label={t.checklist} aria-valuemin={0} aria-valuemax={checked.length} aria-valuenow={done}><i style={{ width: `${(done / checked.length) * 100}%` }} /></div>
                <small>{numbers.format(done)} / {numbers.format(checked.length)}</small>
              </button>
            )}
            <h2 className="section-title">{t.action}</h2>
            <div className="action-grid">
              <button type="button" className="action-card" onClick={() => openView('help')}><span className="action-icon"><Icon name="help" /></span><strong>{t.get}</strong><small>{t.today}</small></button>
              <button type="button" className="action-card" onClick={() => openView('share')}><span className="action-icon"><Icon name="plus" /></span><strong>{t.share}</strong><small>{t.sharePrompt}</small></button>
              <button type="button" className="action-card" onClick={() => openView('explore')}><span className="action-icon"><Icon name="explore" /></span><strong>{t.explore}</strong><small>{t.learnTitle}</small></button>
              <button type="button" className="action-card" onClick={() => openView('journeys')}><span className="action-icon"><Icon name="journeys" /></span><strong>{t.journeys}</strong><small>{t.checklist}</small></button>
            </div>
            <ul className="chips" aria-label={t.categories}>{t.shortcuts.map(label => <li key={label}>{label}</li>)}</ul>
            <aside className="partner" aria-labelledby="partner-title">
              <div><p className="eyebrow">{t.sponsored}</p><h2 id="partner-title">{t.partner}</h2><p>{t.partnerEmpty}</p></div>
            </aside>
          </section>
        )}

        {view === 'help' && (
          <section className="view" aria-live="polite">
            <header className="view-head">
              <AiDot state="idle" />
              <div><p className="eyebrow">{t.get}</p><h2 id="view-title" tabIndex={-1}>{t.resultTitle}</h2></div>
              <span className="tag-ai">{t.aiTag}</span>
            </header>
            {question && <p className="bubble-user">{question}</p>}
            <div className="ai-surface">
              <p className="ai-say">{t.selectType}</p>
              <div className="choice-row">
                <label className={poaType === 'cases' ? 'choice selected' : 'choice'}><input type="radio" name="poa" checked={poaType === 'cases'} onChange={() => setPoaType('cases')} />{t.caseType}</label>
                <label className={poaType === 'other' ? 'choice selected' : 'choice'}><input type="radio" name="poa" checked={poaType === 'other'} onChange={() => setPoaType('other')} />{t.otherType}</label>
              </div>
              <label className="check-line"><input type="checkbox" checked={citizen} onChange={e => setCitizen(e.target.checked)} />{t.citizen}</label>
              <button type="button" className="btn-primary" style={{ justifySelf: 'start' }} onClick={() => setGuidance(getRemotePoaGuidance({ citizen, poaType }))}>{t.continue}</button>
            </div>
            {guidance && (
              <div className="help-grid">
                <section className="source-block" aria-label={t.fromSources}>
                  <p className="block-label">{guidance.status === 'supported' ? t.official : t.verifiable}</p>
                  {guidance.status === 'supported'
                    ? <><h3>{language === 'en' ? guidance.title : t.poaTitle}</h3><ol>{steps.map(step => <li key={step}>{step}</li>)}</ol></>
                    : <p>{language === 'en' ? guidance.message : t.limitation}</p>}
                  <p className="source-line">
                    <span>{guidance.source.title}</span>
                    <span>{t.checked} {guidance.source.checkedAt}</span>
                    <span>{t.published} {guidance.source.publishedDate}</span>
                    <a href={guidance.source.url} target="_blank" rel="noreferrer">{t.source}</a>
                  </p>
                  {guidance.status === 'supported' && <button type="button" className="btn-primary" style={{ justifySelf: 'start' }} onClick={() => setJourneySaved(true)}>{t.journeys} +</button>}
                  {journeySaved && <p className="note" role="status">{t.saved}</p>}
                  <p className="note">{t.concept}</p>
                </section>
                <section className="people-block" aria-label={t.whatPeopleSay}>
                  <p className="block-label">{t.whatPeopleSay}</p>
                  <p className="empty-text">{t.empty}</p>
                </section>
              </div>
            )}
          </section>
        )}

        {view === 'share' && (
          <section className="view">
            <div><p className="eyebrow">{t.share}</p><h2 id="view-title" tabIndex={-1}>{t.shareTitle}</h2><p className="lede">{t.sharePrompt}</p></div>
            {!submitted ? (
              <form className="share-form" onSubmit={e => { e.preventDefault(); setSubmitted(true); }}>
                <label className="sr-only" htmlFor="story">{t.shareTitle}</label>
                <textarea id="story" rows={6} value={story} onChange={e => setStory(e.target.value)} placeholder={t.placeholder} />
                <label className="check-line"><input type="checkbox" required />{t.consent}</label>
                <button className="btn-primary" type="submit" style={{ justifySelf: 'start' }}>{t.review}</button>
              </form>
            ) : (
              <div className="draft-card">
                <p className="draft-head"><Icon name="check" />{t.draftTitle}</p>
                {story && <p className="draft-text">{story}</p>}
                <p className="note" role="status">{t.pending}</p>
                <button type="button" className="btn-ghost" onClick={() => setSubmitted(false)}>{t.edit}</button>
              </div>
            )}
          </section>
        )}

        {view === 'explore' && (
          <section className="view">
            <div><p className="eyebrow">{t.explore}</p><h2 id="view-title" tabIndex={-1}>{t.learnTitle}</h2></div>
            <section className="community-block" aria-label={t.whatPeopleSay}>
              <p className="block-label">{t.whatPeopleSay}</p>
              <p className="empty-text">{t.empty}</p>
            </section>
            <div className="how-box">
              <strong>{t.howTitle}</strong>
              <p>{t.howBody}</p>
              <div className="pill-demo" aria-hidden="true"><span>{t.reactSame}</span><span>{t.reactDiff}</span></div>
            </div>
          </section>
        )}

        {view === 'journeys' && (
          <section className="view">
            <div><p className="eyebrow">{t.journeys}</p><h2 id="view-title" tabIndex={-1}>{t.checklist}</h2></div>
            <p className="note">{t.savedHere}</p>
            {journeySaved && journeyGuidance.status === 'supported' ? (
              <>
                <div className="hair" role="progressbar" aria-label={t.checklist} aria-valuemin={0} aria-valuemax={checked.length} aria-valuenow={done}><i style={{ width: `${(done / checked.length) * 100}%` }} /></div>
                <p className="progress-text">{numbers.format(done)} / {numbers.format(checked.length)}</p>
                <div className="journey-list">
                  {journeyGuidance.steps.map((item, index) => (
                    <label className="journey-step" key={item}>
                      <input type="checkbox" checked={checked[index]} onChange={e => setChecked(current => current.map((value, i) => i === index ? e.target.checked : value))} />
                      <span className="step-count">{numbers.format(index + 1)}</span>
                      <span>{language === 'en' ? item : t.poaSteps[index]}</span>
                      <small>{t.completed}</small>
                    </label>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state"><p>{t.journeyEmpty}</p><button type="button" className="btn-primary" onClick={() => openView('help')}>{t.get}</button></div>
            )}
          </section>
        )}

        <footer className="site-footer"><span>{t.footer}</span><span>{t.privacyLabel}</span></footer>
      </div>
    </main>
  );
}
