import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mashya — Real life in Egypt, figured out together',
  description: 'A friendly guide to finding a clear next step for everyday life in Egypt.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr">
      <body>{children}</body>
    </html>
  );
}
