// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import nextConfig from './next.config';

afterEach(() => vi.unstubAllEnvs());

const robotsFor = async (source: string) => {
  const rules = await nextConfig.headers!();
  return rules.filter(rule => rule.source === source).flatMap(rule => rule.headers).find(header => header.key === 'X-Robots-Tag')?.value;
};

describe('the update description the store apps read', () => {
  it('may be read from inside the apps and is never kept as a stale copy', async () => {
    const rules = await nextConfig.headers!();
    const headers = rules.filter(rule => rule.source === '/app-update/latest.json').flatMap(rule => rule.headers);
    expect(headers).toEqual(expect.arrayContaining([{ key: 'Access-Control-Allow-Origin', value: '*' }, { key: 'Cache-Control', value: 'no-store' }]));
  });
});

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
