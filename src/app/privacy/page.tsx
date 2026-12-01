import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { legalConfig } from '@/lib/legal/config';
import { privacy } from '@/lib/legal/content';

export const metadata: Metadata = { title: 'Privacy policy · Ma’aya' };

export default function Page() {
  return <LegalPage doc={privacy} config={legalConfig()} />;
}
