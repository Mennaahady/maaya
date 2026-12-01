import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { legalConfig } from '@/lib/legal/config';
import { support } from '@/lib/legal/content';

export const metadata: Metadata = { title: 'Support · Ma’aya' };

export default function Page() {
  return <LegalPage doc={support} config={legalConfig()} />;
}
