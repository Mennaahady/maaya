import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { legalConfig } from '@/features/legal/config';
import { privacy } from '@/features/legal/content';

export const metadata: Metadata = { title: 'Privacy policy · Ma’aya' };

export default function Page() {
  return <LegalPage doc={privacy} config={legalConfig()} />;
}
