import Link from 'next/link';
import { MakerLine } from './maker-line';

type Props = { googlePlay: string | null; appStore: string | null };

/** The website's home page: what Ma'aya is, where to get the app, and the pages the stores ask for. In both languages. */
export function GetTheApp({ googlePlay, appStore }: Props) {
  return (
    <main className="get-app">
      {/* A plain image: next/image writes a style attribute, which the Content-Security-Policy forbids. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="get-app-mark" src="/maaya-mark.svg" alt="" width={360} height={360} />
      <h1>ma’aya<i>.</i> <span lang="ar">معايا</span></h1>
      <section lang="en" dir="ltr">
        <h2>Real life in Egypt, figured out together</h2>
        <p>Steps from sources you can check, places near you, and what happened to people who did it before you. Ma’aya is an app for Android and iPhone. It is not a government service.</p>
      </section>
      <section lang="ar" dir="rtl">
        <h2>الحياة في مصر، نفهمها سوا</h2>
        <p>خطوات من مصادر تقدر تراجعها، وأماكن قريبة منك، واللي حصل مع ناس عدّت قبلك. معايا تطبيق للأندرويد والآيفون. ومش خدمة حكومية.</p>
      </section>
      <div className="actions stores">
        {googlePlay && <a className="btn" href={googlePlay}>Get it on Google Play · حمّله من Google Play</a>}
        {appStore && <a className="btn" href={appStore}>Download on the App Store · حمّله من App Store</a>}
        {!googlePlay && !appStore && <p className="notice">The apps are not in the stores yet. · التطبيق لسه مانزلش على المتاجر.</p>}
      </div>
      <nav className="legal-links" aria-label="Privacy, terms and support">
        <Link href="/privacy">Privacy · الخصوصية</Link>
        <Link href="/terms">Terms · الشروط</Link>
        <Link href="/support">Support · الدعم</Link>
        <Link href="/delete-account">Delete my account · امسح حسابي</Link>
      </nav>
      <p className="maker"><MakerLine text="A product of MJOAT · منتج من MJOAT" /></p>
    </main>
  );
}
