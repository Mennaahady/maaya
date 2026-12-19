'use client';

import Link from 'next/link';
import { Stranded } from '@/components/stranded';

/** Shown when a page breaks. The error's own text is never shown: it means nothing to a reader and may hold details. */
export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Stranded
      en={{ title: 'Something went wrong', body: 'Try again. If it keeps happening, tell us through the support page.' }}
      ar={{ title: 'حصلت مشكلة', body: 'جرّب تاني. ولو فضلت تحصل قولّنا من صفحة الدعم.' }}
    >
      <button type="button" className="btn" onClick={() => retry()}>Try again · جرّب تاني</button>
      <Link className="btn ghost" href="/support">Support · الدعم</Link>
    </Stranded>
  );
}
