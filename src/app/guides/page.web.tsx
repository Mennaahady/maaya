import { GuideIndex } from '@/components/guide-page';
import { guideIndexMetadata } from '@/knowledge/guides/metadata';

export const metadata = guideIndexMetadata('en');

export default function Page() {
  return <GuideIndex />;
}
