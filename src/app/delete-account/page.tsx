import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { legalConfig } from '@/features/legal/config';
import { deleteAccount } from '@/features/legal/content';

export const metadata: Metadata = { title: 'Delete your Ma’aya account · Ma’aya' };

export default function Page() {
  return <LegalPage doc={deleteAccount} config={legalConfig()} />;
}
