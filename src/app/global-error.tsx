'use client';

import './globals.css';
import { Stranded } from '@/components/stranded';

/** Shown when the frame around every page breaks. It replaces that frame, so it brings its own document and styles. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <title>Something went wrong · Ma’aya</title>
        <Stranded
          en={{ title: 'Something went wrong', body: 'Try again, or go back to the home page.' }}
          ar={{ title: 'حصلت مشكلة', body: 'جرّب تاني، أو ارجع للصفحة الرئيسية.' }}
        >
          <button type="button" className="btn" onClick={() => retry()}>Try again · جرّب تاني</button>
          {/* A plain link on purpose: after a failure this deep, load the site afresh. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="btn ghost" href="/">Home · الرئيسية</a>
        </Stranded>
      </body>
    </html>
  );
}
