import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Aref_Ruqaa, Baloo_Bhaijaan_2, Cairo } from 'next/font/google';
import './globals.css';
import { VisitCounter } from '@/components/visit-counter';
import { countsVisits } from '@/lib/http/switches';

// Display face matches the rounded wordmark; Cairo carries text; Aref Ruqaa is reserved for people's quotes.
const display = Baloo_Bhaijaan_2({ subsets: ['arabic', 'latin'], weight: ['600', '800'], variable: '--font-display', display: 'swap' });
const ui = Cairo({ subsets: ['arabic', 'latin'], weight: ['400', '600', '700', '800'], variable: '--font-ui', display: 'swap' });
const hand = Aref_Ruqaa({ subsets: ['arabic', 'latin'], weight: ['400', '700'], variable: '--font-hand', display: 'swap' });

export const metadata: Metadata = {
  title: 'Ma’aya | Visa, residency and paperwork help for foreigners in Egypt',
  description: 'Free guide for people new to Cairo: residence permit, visa extension, customs, SIM card and driving licence steps, in English and Arabic.',
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The website's Content-Security-Policy carries a fresh nonce for each request (src/proxy.ts), and Next.js can only
  // put it on a page that is rendered per request. The store apps' pages are exported once, with no server, so skip it there.
  if (process.env.MAAYA_NATIVE_BUILD !== '1') await connection();
  return (
    <html lang="en" dir="ltr" className={`${display.variable} ${ui.variable} ${hand.variable}`}>
      <body>
        {children}
        {countsVisits(process.env) && <VisitCounter />}
      </body>
    </html>
  );
}
