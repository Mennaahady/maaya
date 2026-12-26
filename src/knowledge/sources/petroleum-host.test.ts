import { describe, expect, it } from 'vitest';
import { isTrustedUrl } from './allowlist';

describe('the Ministry of Petroleum site', () => {
  it('is trusted on https, with or without www, and nothing that only looks like it', () => {
    expect(isTrustedUrl('https://www.petroleum.gov.eg/ar-eg/media-center/news/news-pages/Pages/mop_210112024_07.aspx')).toBe(true);
    expect(isTrustedUrl('https://petroleum.gov.eg/')).toBe(true);
    expect(isTrustedUrl('http://petroleum.gov.eg/')).toBe(false);
    expect(isTrustedUrl('https://petroleum.gov.eg.evil.example/')).toBe(false);
    expect(isTrustedUrl('https://notpetroleum.gov.eg/')).toBe(false);
  });
});
