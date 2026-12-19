import type { Metadata } from 'next';
import Link from 'next/link';
import { Stranded } from '@/components/stranded';

export const metadata: Metadata = { title: 'Page not found · Ma’aya' };

export default function NotFound() {
  return (
    <Stranded
      en={{ title: 'This page does not exist', body: 'The address may be old or mistyped.' }}
      ar={{ title: 'الصفحة دي مش موجودة', body: 'يمكن العنوان قديم أو مكتوب غلط.' }}
    >
      <Link className="btn" href="/">Home · الرئيسية</Link>
      <Link className="btn ghost" href="/support">Support · الدعم</Link>
    </Stranded>
  );
}
