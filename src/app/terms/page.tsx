import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { legalConfig } from '@/features/legal/config';
import { terms } from '@/features/legal/content';

export const metadata: Metadata = { title: 'Terms of use · Ma’aya' };

export default function Page() {
  return <LegalPage doc={terms} config={legalConfig()} />;
}
