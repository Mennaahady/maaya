import { GuideIndex } from '@/components/guide-page';
import { guideIndexMetadata } from '@/lib/guides/metadata';

export const metadata = guideIndexMetadata('ar');

export default function Page() {
  return <GuideIndex lang="ar" />;
}
