import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GuidePage } from '@/components/guide-page';
import { findGuide, guideState } from '@/lib/guides/guides';
import { SEARCH_META } from '@/lib/guides/search-meta';
import { siteUrl } from '@/lib/http/site';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const procedure = findGuide((await params).id);
  if (!procedure) return {};
  const site = siteUrl();
  const search = SEARCH_META[procedure.id];
  return {
    title: `${search?.title ?? procedure.title.en} · Ma’aya`,
    description: `${search?.description ?? `${procedure.title.en}.`} Ma’aya is not a government service.`,
    ...(site ? { alternates: { canonical: `${site}/guides/${procedure.id}` } } : {}),
    // A guide whose steps are being rechecked has nothing to show a search engine.
    ...(guideState(procedure, new Date()).kind === 'stale' ? { robots: { index: false } } : {}),
  };
}

export default async function Page({ params }: Props) {
  const procedure = findGuide((await params).id);
  if (!procedure) notFound();
  return <GuidePage procedure={procedure} />;
}
