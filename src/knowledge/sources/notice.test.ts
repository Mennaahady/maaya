// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Procedure } from '@/knowledge/procedures/types';
import { validateCatalog } from '@/knowledge/procedures/evaluate';
import { isTrustedUrl } from './allowlist';
import { sourcePages } from './pages';

/**
 * A paper notice posted at a government office, photographed by the founder, has no web address. It is accepted
 * only when it is on the list the founder keeps, like a trusted site.
 */
const NOTICE = 'notice:ramses-registry-office';

const withSource = (url: string): Procedure => ({
  id: 'x', category: 'papers', title: { en: 'X', ar: 'س' }, keywords: { en: ['x'], ar: ['س'] }, questions: [], audiences: ['egyptian'],
  sources: [{ id: 's', title: { en: 'T', ar: 'ت' }, publisher: { en: 'P', ar: 'ن' }, url, publishedDate: null, checkedAt: '2026-12-13', reviewBy: '2027-01-12', owner: 'founder', scope: { en: 'S', ar: 'م' } }],
  steps: [{ id: 'a', text: { en: 'A', ar: 'أ' }, sourceId: 's' }], fees: [], notEstablished: [],
});

describe('a notice photographed at an office', () => {
  it('is trusted when it is on the founder’s list', () => {
    expect(isTrustedUrl(NOTICE)).toBe(true);
  });

  it('is not trusted when it is not on the list', () => {
    expect(isTrustedUrl('notice:some-other-office')).toBe(false);
  });

  it('passes the catalog check without a web address', () => {
    expect(validateCatalog([withSource(NOTICE)])).toEqual([]);
  });

  it('still rejects a plain web address that is not secure', () => {
    expect(validateCatalog([withSource('http://moi.gov.eg/')]).join(' ')).toMatch(/url must be/);
  });

  it('is not a page to open and compare', () => {
    expect(sourcePages([withSource(NOTICE)])).toEqual([]);
  });
});
