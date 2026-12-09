import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoViolations } from '@/test/a11y';
import { PUBLIC_PAGES, siteUrl } from '@/lib/http/site';
import PageError from './error';
import NotFound from './not-found';
import robots from './robots';
import sitemap from './sitemap';

afterEach(() => { vi.unstubAllEnvs(); });

describe('the missing-page and broken-page screens', () => {
  it('says in both languages that the page does not exist, and offers a way back', async () => {
    const { container } = render(<NotFound />);
    expect(screen.getByRole('heading', { name: 'This page does not exist' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'الصفحة دي مش موجودة' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /support/i })).toHaveAttribute('href', '/support');
    expect(container.innerHTML).not.toContain('style=');
    await expectNoViolations(container, { region: { enabled: false } });
  });

  it('offers to try again when a page breaks, and never shows the error’s own text', async () => {
    const retry = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<PageError error={new Error('secret database detail')} retry={retry} />);
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(container.textContent).not.toContain('secret database detail');
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(retry).toHaveBeenCalledOnce();
    expect(container.innerHTML).not.toContain('style=');
  });
});

describe('sitemap and robots', () => {
  it('lists the public pages under the site’s own address, only once that address is set', () => {
    expect(sitemap()).toEqual([]);
    vi.stubEnv('SITE_URL', 'https://maaya.example/anything');
    const urls = sitemap().map(entry => entry.url);
    expect(urls.slice(0, 5)).toEqual(['https://maaya.example/', 'https://maaya.example/privacy', 'https://maaya.example/terms', 'https://maaya.example/support', 'https://maaya.example/delete-account']);
    expect(urls).toContain('https://maaya.example/guides');
    expect(urls).toContain('https://maaya.example/guides/egypt-e-visa');
    expect(urls.every(url => url.startsWith('https://maaya.example/'))).toBe(true);
  });

  it('lists only pages that exist', () => {
    for (const page of PUBLIC_PAGES) expect(existsSync(join(process.cwd(), 'src/app', page, 'page.tsx'))).toBe(true);
  });

  it('keeps the moderators’ page and the server routes out of search engines, and names the sitemap when it can', () => {
    expect(robots()).toEqual({ rules: { userAgent: '*', allow: '/', disallow: ['/moderate', '/api/'] } });
    vi.stubEnv('SITE_URL', 'https://maaya.example');
    expect(robots().sitemap).toBe('https://maaya.example/sitemap.xml');
  });

  it('never guesses an address, and takes only https', () => {
    for (const value of ['', 'maaya.example', 'http://maaya.example', 'not a url']) expect(siteUrl({ SITE_URL: value })).toBeNull();
    expect(siteUrl({})).toBeNull();
  });

  it('has no admin page left over', () => {
    expect(existsSync(join(process.cwd(), 'src/app/admin'))).toBe(false);
  });
});
