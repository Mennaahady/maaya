// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import nextConfig from './next.config';

afterEach(() => vi.unstubAllEnvs());

const robotsFor = async (source: string) => {
  const rules = await nextConfig.headers!();
  return rules.filter(rule => rule.source === source).flatMap(rule => rule.headers).find(header => header.key === 'X-Robots-Tag')?.value;
};

describe('what search engines are told', () => {
  it('lets them list the live website', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(await robotsFor('/:path*')).toBeUndefined();
  });

  it('keeps test copies and a developer’s machine out of search results', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(await robotsFor('/:path*')).toBe('noindex, nofollow');
    vi.stubEnv('VERCEL_ENV', '');
    expect(await robotsFor('/:path*')).toBe('noindex, nofollow');
  });

  it('serves the website-only pages (page.web.tsx) on the website', () => {
    expect(nextConfig.pageExtensions).toContain('web.tsx');
  });

  it('never lets them list the moderators’ page', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(await robotsFor('/moderate')).toBe('noindex, nofollow');
  });
});
