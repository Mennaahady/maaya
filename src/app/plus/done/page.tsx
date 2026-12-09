import type { Metadata } from 'next';
import Link from 'next/link';
import { plusCopy } from '@/components/plus-copy';

export const metadata: Metadata = { title: 'Thank you · Ma’aya', robots: { index: false } };

function Note({ language }: { language: 'en' | 'ar' }) {
  const t = plusCopy[language];
  return (
    <article lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'} className="legal-version">
      <h2>{t.doneTitle}</h2>
      <p className="lede dark">{t.doneBody}</p>
      <p>{t.doneCheck}</p>
    </article>
  );
}

/** Where Kashier sends people after paying. It claims nothing: only the confirmed payment starts Plus. */
export default function Page() {
  return (
    <main className="legal-page">
      <p className="back"><Link href="/">{plusCopy.en.doneBack} · {plusCopy.ar.doneBack}</Link></p>
      <Note language="en" />
      <Note language="ar" />
    </main>
  );
}
