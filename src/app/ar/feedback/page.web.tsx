import type { Metadata } from 'next';
import { FeedbackPage } from '@/components/feedback-page';

export const metadata: Metadata = { title: 'ابعتلنا رأيك · معايا', robots: { index: false } };

export default function Page() {
  return <FeedbackPage lang="ar" />;
}
