'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { getDirection, type Language } from '@/lib/i18n/direction';
import { getRemotePoaGuidance, type GuidanceResult } from '@/lib/guidance/remote-poa';

type Copy = {
  tagline: string; title: string; intro: string; ask: string; placeholder: string; privacy: string; go: string;
  get: string; share: string; explore: string; journeys: string; categories: string; procedures: string; legal: string;
  home: string; people: string; today: string; action: string; caseType: string; otherType: string; citizen: string; continue: string;
  limitation: string; official: string; source: string; completed: string; checklist: string; savedHere: string;
  shareTitle: string; sharePrompt: string; review: string; pending: string; learnTitle: string; empty: string;
  partner: string; partnerEmpty: string; sponsored: string; footer: string; fromSources: string; whatPeopleSay: string; demo: string; selectType: string; privacyLabel: string;
  resultTitle: string; concept: string; saved: string; journeyEmpty: string;
};

const copy: Record<Language, Copy> = {
  en: {
    tagline: 'A little less figuring it out alone.', title: 'What do you need to get done today?',
    intro: 'Real-life know-how from people who’ve been there. Find a next step, share what happened, and make the everyday stuff easier.',
    ask: 'Start with what’s on your mind', placeholder: 'Tell us what you’re trying to do…', privacy: 'Leave out ID numbers and private details.', go: 'Find my next step',
    get: 'Get help', share: 'Share my experience', explore: 'Explore experiences', journeys: 'My journeys', categories: 'A few places to start', procedures: 'Everyday procedures', legal: 'Legal & paperwork',
    home: 'Home', people: 'From people, for people', today: 'A clearer next step', action: 'Choose your path', caseType: 'General power of attorney for cases', otherType: 'Something else', citizen: 'I’m an Egyptian citizen', continue: 'Show me what’s known',
    limitation: 'We don’t have enough verified information for this situation yet. We’ll say what is known and link you to a safe place to check.', official: 'FROM THE SOURCES', source: 'Open source', fromSources: 'FROM THE SOURCES', whatPeopleSay: 'WHAT PEOPLE SAY', completed: 'Done', checklist: 'Your small checklist', savedHere: 'Prototype only: progress stays in this page and is not saved to an account.',
    shareTitle: 'What happened when you tried it?', sharePrompt: 'Your experience can help someone take their next step.', review: 'Review my story', pending: 'Prototype only: this draft is not sent or published. A real community would review it before anyone could see it.',
    learnTitle: 'Real people. Real context.', empty: 'No community stories here yet. We won’t fill this with made-up experiences.', partner: 'Good local finds', partnerEmpty: 'We’re still meeting local businesses. No partner offers are live yet.', sponsored: 'Paid partner', footer: 'Made for getting through the everyday, together.', demo: 'A first look at Mashya', selectType: 'What kind of paperwork?', privacyLabel: 'Your details stay in this browser demo.', resultTitle: 'Your next steps', concept: 'Concept preview • Nothing submitted or stored', saved: 'Added to My Journeys in this browser demo.', journeyEmpty: 'No journeys yet. Start with a source-backed Get Help flow and add its steps to your list.',
  },
  ar: {
    tagline: 'مش لازم تفهم كل حاجة لوحدك.', title: 'محتاج تخلّص إيه النهارده؟',
    intro: 'خبرة حقيقية من ناس عدّت بنفس المواقف. اعرف خطوتك الجاية، شارك اللي حصل، وخلي تفاصيل الحياة اليومية أسهل.',
    ask: 'ابدأ من اللي في بالك', placeholder: 'احكيلنا بتحاول تعمل إيه…', privacy: 'من غير أرقام هوية أو تفاصيل خاصة.', go: 'اعرف خطوتك الجاية',
    get: 'محتاج مساعدة', share: 'احكيلنا حصل معاك إيه', explore: 'شوف تجارب الناس', journeys: 'مشاويري', categories: 'نبدأ منين؟', procedures: 'إجراءات يومية', legal: 'ورق وحاجات قانونية',
    home: 'الرئيسية', people: 'من الناس للناس', today: 'خطوة أوضح', action: 'اختار طريقك', caseType: 'توكيل عام رسمي في القضايا', otherType: 'نوع تاني', citizen: 'أنا مواطن/ة مصري/ة', continue: 'ورّيني المتاح',
    limitation: 'لسه ماعندناش معلومات موثوقة كفاية للحالة دي. هنوضح المتاح ونوصلك لمكان آمن للتأكد.', official: 'من المصادر', source: 'افتح المصدر', fromSources: 'من المصادر', whatPeopleSay: 'اللي الناس بتقوله', completed: 'تم', checklist: 'قائمة خطواتك', savedHere: 'نسخة تجريبية: التقدم موجود في الصفحة دي ومش محفوظ في حساب.',
    shareTitle: 'حصل إيه لما جرّبت؟', sharePrompt: 'تجربتك ممكن تساعد حد يعرف خطوته الجاية.', review: 'راجع حكايتي', pending: 'نسخة تجريبية: الحكاية مش بتتبعت أو بتتنشر. المجتمع الحقيقي بيراجعها قبل ما حد يشوفها.',
    learnTitle: 'ناس حقيقية. تفاصيل تفرق.', empty: 'لسه مافيش حكايات من المجتمع هنا. مش هنخترع تجارب.', partner: 'أماكن حلوة قريبة', partnerEmpty: 'لسه بنتعرف على المحلات والأماكن المحلية. مافيش عروض شغالة دلوقتي.', sponsored: 'شريك مدفوع', footer: 'الحياة أسهل لما نعدّيها سوا.', demo: 'تجربة أولية لماشية', selectType: 'نوع الورق إيه؟', privacyLabel: 'تفاصيلك بتفضل في النسخة التجريبية دي.', resultTitle: 'خطواتك الجاية', concept: 'عرض تجريبي • ما اتبعتش أو اتحفظت بيانات', saved: 'اتضافت لمشاويري في النسخة التجريبية دي.', journeyEmpty: 'لسه مافيش مشاوير. ابدأ بمعلومة موثوقة واضيف خطواتها لقائمتك.',
  },
};

export default function HomeScreen() {
  const [language, setLanguage] = useState<Language>('en');
  const [question, setQuestion] = useState('');
  const [panel, setPanel] = useState<'help' | 'share' | 'learn' | 'journeys' | null>(null);
  const [poaType, setPoaType] = useState<'cases' | 'other'>('cases');
  const [citizen, setCitizen] = useState(true);
  const [guidance, setGuidance] = useState<GuidanceResult | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [checked, setChecked] = useState<boolean[]>([false, false, false, false]);
  const [journeySaved, setJourneySaved] = useState(false);
  const t = copy[language];
  const dir = getDirection(language);
  const journeyGuidance = getRemotePoaGuidance({ citizen: true, poaType: 'cases' });

  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = dir; }, [language, dir]);

  function openPanel(next: 'help' | 'share' | 'learn' | 'journeys') {
    setPanel(next);
    setGuidance(null);
    setSubmitted(false);
    window.setTimeout(() => document.getElementById('workspace')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 0);
  }

  return (
    <main className="page-shell" lang={language} dir={dir}>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Mashya — home"><Image className="brand-logo" src="/mashya-lockup.webp" alt="Mashya ماشية" width={190} height={64} priority /></a>
        <nav className="desktop-nav" aria-label={t.action}>
          <button onClick={() => openPanel('help')}>{t.get}</button><button onClick={() => openPanel('learn')}>{t.explore}</button><button onClick={() => openPanel('journeys')}>{t.journeys}</button>
        </nav>
        <label className="language-picker"><span className="sr-only">{language === 'en' ? 'Language' : 'اللغة'}</span><select aria-label={language === 'en' ? 'Language' : 'اللغة'} value={language} onChange={e => setLanguage(e.target.value as Language)}><option value="en">EN</option><option value="ar">عربي</option></select></label>
      </header>

      <section id="top" className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" />{t.demo}</p>
          <h1>{t.title}</h1>
          <p className="hero-description">{t.intro}</p>
          <form className="question-card" onSubmit={e => { e.preventDefault(); openPanel('help'); }}>
            <label htmlFor="question">{t.ask}</label>
            <textarea id="question" rows={2} maxLength={500} value={question} onChange={e => setQuestion(e.target.value)} placeholder={t.placeholder} />
            <div className="question-footer"><span className="privacy-note">{t.privacy}</span><button type="submit">{t.go}</button></div>
          </form>
          <div className="hero-sticker" aria-hidden="true"><span>حبة حبة</span></div>
        </div>
        <aside className="hero-art" aria-label={t.people}>
          <div className="sun-disc" /><div className="art-copy"><span>ماشية</span><strong>{t.people}</strong><small>CAIRO • EVERYDAY • TOGETHER</small></div>
          <div className="road-line" />
        </aside>
      </section>

      <section className="action-section" aria-labelledby="actions-heading">
        <div className="section-heading"><p className="eyebrow">{t.action}</p><h2 id="actions-heading">{t.categories}</h2></div>
        <div className="action-grid">
          <button className="action-card action-purple" onClick={() => openPanel('help')}><span className="card-index">01</span><span className="action-icon">↗</span><strong>{t.get}</strong><small>{t.today}</small></button>
          <button className="action-card action-orange" onClick={() => openPanel('share')}><span className="card-index">02</span><span className="action-icon">✳</span><strong>{t.share}</strong><small>{t.sharePrompt}</small></button>
          <button className="action-card action-cream" onClick={() => openPanel('learn')}><span className="card-index">03</span><span className="action-icon">☺</span><strong>{t.explore}</strong><small>{t.learnTitle}</small></button>
          <button className="action-card action-rose" onClick={() => openPanel('journeys')}><span className="card-index">04</span><span className="action-icon">✓</span><strong>{t.journeys}</strong><small>{t.checklist}</small></button>
        </div>
      </section>

      <section className="category-strip"><span>{t.categories}</span><b>{t.procedures}</b><b>{t.legal}</b><b>🏠 {language === 'en' ? 'Home & housing' : 'البيت والسكن'}</b><b>✦ {language === 'en' ? 'Everyday life' : 'الحياة اليومية'}</b></section>

      <section id="workspace" className="workspace" aria-live="polite">
        {panel === 'help' && <div className="workspace-card help-panel"><p className="eyebrow">{t.get} · 01</p><h2>{t.resultTitle}</h2><p className="panel-intro">{t.selectType}</p>
          <div className="choice-row"><label className={poaType === 'cases' ? 'choice selected' : 'choice'}><input type="radio" name="poa" checked={poaType === 'cases'} onChange={() => setPoaType('cases')} />{t.caseType}</label><label className={poaType === 'other' ? 'choice selected' : 'choice'}><input type="radio" name="poa" checked={poaType === 'other'} onChange={() => setPoaType('other')} />{t.otherType}</label></div>
          <label className="check-line"><input type="checkbox" checked={citizen} onChange={e => setCitizen(e.target.checked)} />{t.citizen}</label>
          <button className="primary-button" onClick={() => setGuidance(getRemotePoaGuidance({ citizen, poaType }))}>{t.continue}</button>
          {guidance && <section className="guidance-result source-block" aria-label={t.fromSources}><p className="result-label">{guidance.status === 'supported' ? t.official : (language === 'en' ? 'What we can verify' : 'المتاح للتأكد')}</p>{guidance.status === 'supported' ? <><h3>{language === 'en' ? guidance.title : 'توكيل عام رسمي عن القضايا عن بُعد'}</h3><ol>{(language === 'en' ? guidance.steps : ['سجّل الدخول على منصة مصر الرقمية واختار خدمة التوكيل العام الرسمي في القضايا عن بُعد.', 'اكتب بيانات المعاملة وادفع الرسوم الظاهرة على الخدمة الرسمية.', 'استخدم تطبيق الهوية الرقمية للتحقق من الأهلية والنية، ثم التوقيع الإلكتروني.', 'اتبع تعليمات الخدمة الرسمية لاستلام التوكيل.']).map(step => <li key={step}>{step}</li>)}</ol></> : <p>{language === 'en' ? guidance.message : t.limitation}</p>}<p className="source-line">{guidance.source.title} · {language === 'en' ? 'Checked' : 'تاريخ المراجعة'} {guidance.source.checkedAt} · {language === 'en' ? 'Published' : 'تاريخ النشر'} {guidance.source.publishedDate} <a href={guidance.source.url} target="_blank" rel="noreferrer">{t.source} ↗</a></p>{guidance.status === 'supported' && <button className="primary-button" onClick={() => setJourneySaved(true)}>{t.journeys} +</button>}{journeySaved && <p className="prototype-note" role="status">{t.saved}</p>}<p className="prototype-note">{t.concept}</p></section>}
        </div>}
        {panel === 'share' && <div className="workspace-card share-panel"><p className="eyebrow">{t.share} · 02</p><h2>{t.shareTitle}</h2><p className="panel-intro">{t.sharePrompt}</p>{!submitted ? <form onSubmit={e => { e.preventDefault(); setSubmitted(true); }}><label htmlFor="story">{t.shareTitle}</label><textarea id="story" rows={5} placeholder={t.placeholder} /><label className="check-line"><input type="checkbox" required />{language === 'en' ? 'I reviewed this draft and want to submit it for moderation.' : 'راجعت الحكاية وعايز/ة أبعتها للمراجعة.'}</label><button className="primary-button" type="submit">{t.review}</button></form> : <p className="inline-notice" role="status">{t.pending}</p>}</div>}
        {panel === 'learn' && <div className="workspace-card"><p className="eyebrow">{t.explore} · 03</p><h2>{t.learnTitle}</h2><section className="empty-state community-block" aria-label={t.whatPeopleSay}><p className="community-label">{t.whatPeopleSay}</p><span aria-hidden="true">☺</span><p>{t.empty}</p></section></div>}
        {panel === 'journeys' && <div className="workspace-card"><p className="eyebrow">{t.journeys} · 04</p><h2>{t.checklist}</h2><p className="prototype-note">{t.savedHere}</p>{journeySaved ? <div className="journey-list">{journeyGuidance.status === 'supported' && journeyGuidance.steps.map((item, index) => <label className="journey-step" key={item}><input type="checkbox" checked={checked[index]} onChange={e => setChecked(current => current.map((value, i) => i === index ? e.target.checked : value))} /><span className="step-count">0{index + 1}</span><span>{language === 'en' ? item : ['سجّل الدخول على منصة مصر الرقمية واختار خدمة التوكيل العام الرسمي في القضايا عن بُعد.','اكتب بيانات المعاملة وادفع الرسوم الظاهرة على الخدمة الرسمية.','استخدم تطبيق الهوية الرقمية للتحقق من الأهلية والنية، ثم التوقيع الإلكتروني.','اتبع تعليمات الخدمة الرسمية لاستلام التوكيل.'][index]}</span><small>{t.completed}</small></label>)}</div> : <div className="empty-state"><p>{t.journeyEmpty}</p><button className="primary-button" onClick={() => openPanel('help')}>{t.get}</button></div>}</div>}
        {!panel && <div className="workspace-hint"><span>✳</span><p>{t.action}</p></div>}
      </section>

      <section className="partner-section"><div><p className="eyebrow">{t.sponsored}</p><h2>{t.partner}</h2><p>{t.partnerEmpty}</p></div><span className="partner-mark" aria-hidden="true">✦</span></section>
      <nav className="mobile-nav" aria-label={language === 'en' ? 'Mobile navigation' : 'قائمة الموبايل'}>
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><span aria-hidden="true">⌂</span>{t.home}</button>
        <button onClick={() => openPanel('help')}><span aria-hidden="true">?</span>{t.get}</button>
        <button className="nav-share" onClick={() => openPanel('share')}><span aria-hidden="true">+</span>{t.share}</button>
        <button onClick={() => openPanel('learn')}><span aria-hidden="true">☺</span>{t.explore}</button>
        <button onClick={() => openPanel('journeys')}><span aria-hidden="true">✓</span>{t.journeys}</button>
      </nav>
      <footer className="site-footer"><span>{t.footer}</span><span>{t.privacyLabel}</span></footer>
    </main>
  );
}


