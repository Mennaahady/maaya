import type { MetadataRoute } from 'next';
import { guidePaths } from '@/knowledge/guides/guides';
import { PUBLIC_PAGES, siteUrl } from '@/shared/site';

// The address is a setting on the server, so it is read when asked, not when built.
export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteUrl();
  return site ? [...PUBLIC_PAGES, ...guidePaths(new Date())].map(page => ({ url: `${site}${page}` })) : [];
}
