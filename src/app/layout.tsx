import type { Metadata } from 'next';
import { Baloo_Bhaijaan_2, Cairo } from 'next/font/google';
import './globals.css';

// Display face matches the rounded wordmark; Cairo carries body text. Both cover Arabic and Latin.
const display = Baloo_Bhaijaan_2({ subsets: ['arabic', 'latin'], weight: ['600', '800'], variable: '--font-display', display: 'swap' });
const ui = Cairo({ subsets: ['arabic', 'latin'], weight: ['400', '600', '700', '800'], variable: '--font-ui', display: 'swap' });

export const metadata: Metadata = {
  title: 'Mashya — Real life in Egypt, figured out together',
  description: 'A friendly guide to finding a clear next step for everyday life in Egypt.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr" className={`${display.variable} ${ui.variable}`}>
      <body>{children}</body>
    </html>
  );
}
