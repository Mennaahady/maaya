import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { sourcePages } from './pages';

describe('sourcePages', () => {
  it('lists each cited page once, with every service that cites it', () => {
    const pages = sourcePages(catalog);
    const urls = pages.map(page => page.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const procedure of catalog) {
      // A notice photographed at an office is not a page.
      for (const source of procedure.sources.filter(item => item.url.startsWith('https://'))) {
        expect(pages.find(page => page.url === source.url)?.procedures).toContain(procedure.id);
      }
    }
  });

  it('keeps the earliest review-by day when two services share a page', () => {
    const [first] = catalog;
    const twin = { ...first, id: 'twin', sources: first.sources.map(source => ({ ...source, reviewBy: '2020-01-01' })) };
    const page = sourcePages([first, twin]).find(item => item.url === first.sources[0].url);
    expect(page?.reviewBy).toBe('2020-01-01');
  });
});
