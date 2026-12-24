import { AppUpdate } from '@/components/app-update';
import { HtmlLang } from '@/components/html-lang';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { Aref_Ruqaa, Baloo_Bhaijaan_2, Cairo, El_Messiri, IBM_Plex_Sans_Arabic, Lalezar } from 'next/font/google';
import './globals.css';
import { VisitCounter } from '@/components/visit-counter';
import { PAGE_LANGUAGE_HEADER } from '@/infrastructure/http/page-language';
import { countsVisits, isTestCopy } from '@/infrastructure/http/switches';

// Lalezar sets the headlines, after Cairo's painted film posters; Baloo stays for the wordmark it matches; Cairo carries text; Aref Ruqaa is for people's quotes.
const display = Lalezar({ subsets: ['arabic', 'latin'], weight: '400', variable: '--font-display', display: 'swap' });
const mark = Baloo_Bhaijaan_2({ subsets: ['arabic', 'latin'], weight: ['600', '800'], variable: '--font-mark', display: 'swap' });
const ui = Cairo({ subsets: ['arabic', 'latin'], weight: ['400', '600', '700', '800'], variable: '--font-ui', display: 'swap' });
const hand = Aref_Ruqaa({ subsets: ['arabic', 'latin'], weight: ['400', '700'], variable: '--font-hand', display: 'swap' });
// Sekka's own two faces, for their card only. Not preloaded: a phone fetches them when the card shows.
const sekkaHead = El_Messiri({ subsets: ['arabic', 'latin'], weight: '700', variable: '--font-sekka-head', display: 'swap', preload: false });
const sekkaText = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '600'], variable: '--font-sekka', display: 'swap', preload: false });

export const metadata: Metadata = {
  title: 'Ma’aya | Visa, residency and paperwork help for foreigners in Egypt',
  description: 'Guide for people new to Cairo: residence permit, visa extension, customs, SIM card and driving licence steps, in English and Arabic.',
};

// The iPhone app draws the page under the status bar and the home bar. viewport-fit=cover lets the page read those
// sizes (env(safe-area-inset-*)), and data-native on <html> tells the stylesheet to leave room for them. The website stays as it was.
const nativeBuild = process.env.MAAYA_NATIVE_BUILD === '1';
export const viewport: Viewport = nativeBuild ? { width: 'device-width', initialScale: 1, viewportFit: 'cover' } : { width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The website's Content-Security-Policy carries a fresh nonce for each request (src/proxy.ts), and Next.js can only
  // put it on a page that is rendered per request. The store apps' pages are exported once, with no server, so skip it there.
  if (process.env.MAAYA_NATIVE_BUILD !== '1') await connection();
  // The proxy says which language the page is in, so <html lang> matches it. The app's exported pages have no proxy and are English.
  const lang = nativeBuild ? 'en' : (await headers()).get(PAGE_LANGUAGE_HEADER) === 'ar' ? 'ar' : 'en';
  return (
    <html lang={lang} dir="ltr" data-native={nativeBuild ? 'true' : undefined} className={`${display.variable} ${mark.variable} ${ui.variable} ${hand.variable} ${sekkaHead.variable} ${sekkaText.variable}`}>
      <body>
        {isTestCopy(process.env) && <p className="test-copy-strip" role="note">Test · <span lang="ar" dir="rtl">تجربة</span></p>}
        {children}
        <HtmlLang />
        {countsVisits(process.env) && <VisitCounter />}
        {nativeBuild && <AppUpdate />}
      </body>
    </html>
  );
}
