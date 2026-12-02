import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/http/site';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const site = siteUrl();
  return {
    // The moderators' page and the server routes have nothing for a search engine.
    rules: { userAgent: '*', allow: '/', disallow: ['/moderate', '/api/'] },
    ...(site ? { sitemap: `${site}/sitemap.xml` } : {}),
  };
}
