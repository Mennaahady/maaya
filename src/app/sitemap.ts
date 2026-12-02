import type { MetadataRoute } from 'next';
import { PUBLIC_PAGES, siteUrl } from '@/lib/http/site';

// The address is a setting on the server, so it is read when asked, not when built.
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrl();
  return site ? PUBLIC_PAGES.map(page => ({ url: `${site}${page}` })) : [];
}
