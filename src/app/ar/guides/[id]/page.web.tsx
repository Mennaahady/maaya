import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GuidePage } from '@/components/guide-page';
import { findGuide } from '@/knowledge/guides/guides';
import { guideMetadata } from '@/knowledge/guides/metadata';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const procedure = findGuide((await params).id);
  return procedure ? guideMetadata(procedure, 'ar') : {};
}

export default async function Page({ params }: Props) {
  const procedure = findGuide((await params).id);
  if (!procedure) notFound();
  return <GuidePage procedure={procedure} lang="ar" />;
}
