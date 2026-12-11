import type { Metadata } from 'next';
import { GuideIndex } from '@/components/guide-page';
import { siteUrl } from '@/lib/http/site';

const site = siteUrl();

export const metadata: Metadata = {
  title: 'Egypt guides for visitors and residents · Ma’aya',
  description: 'Plain steps for visas, residence, customs and other everyday paperwork in Egypt. Ma’aya is not a government service.',
  ...(site ? { alternates: { canonical: `${site}/guides` } } : {}),
};

export default function Page() {
  return <GuideIndex />;
}
