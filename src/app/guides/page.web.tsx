import type { Metadata } from 'next';
import { GuideIndex } from '@/components/guide-page';
import { siteUrl } from '@/lib/http/site';

const site = siteUrl();

export const metadata: Metadata = {
  title: 'Living in Egypt as a foreigner: visa and residency guides · Ma’aya',
  description: 'Moving to Cairo or visiting Egypt: visa extension, residence permit, customs, SIM card and driving licence steps. Ma’aya is not a government service.',
  ...(site ? { alternates: { canonical: `${site}/guides` } } : {}),
};

export default function Page() {
  return <GuideIndex />;
}
