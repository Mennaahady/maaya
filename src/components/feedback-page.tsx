import Link from 'next/link';
import type { Language } from '@/shared/i18n/direction';
import { Feedback } from './feedback';
import { feedbackCopy } from './feedback-copy';

/** The feedback form on a page of its own, for the footer link. Website only. */
export function FeedbackPage({ lang }: { lang: Language }) {
  const t = feedbackCopy[lang];
  const other = lang === 'ar' ? 'en' : 'ar';
  return (
    <main className="legal-page" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <p className="back feedback-back">
        <Link href="/">{t.back}</Link>
        {' · '}<Link href={other === 'ar' ? '/ar/feedback' : '/feedback'} lang={other}>{other === 'ar' ? 'العربية' : 'English'}</Link>
      </p>
      <article className="legal-version" aria-labelledby="feedback-title">
        <h1 id="feedback-title">{t.pageTitle}</h1>
        <p>{t.pageIntro}</p>
        <Feedback language={lang} startOpen />
      </article>
    </main>
  );
}
