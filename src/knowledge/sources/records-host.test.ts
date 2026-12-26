import { describe, expect, it } from 'vitest';
import { isTrustedUrl } from './allowlist';

describe('the Defence Ministry military records site', () => {
  it('is trusted on https, and only that host, not the whole ministry domain', () => {
    expect(isTrustedUrl('https://seglat.mod.gov.eg/Application.aspx')).toBe(true);
    expect(isTrustedUrl('http://seglat.mod.gov.eg/Application.aspx')).toBe(false);
    expect(isTrustedUrl('https://seglat.mod.gov.eg.evil.example/Application.aspx')).toBe(false);
    expect(isTrustedUrl('https://notseglat.mod.gov.eg/')).toBe(false);
    expect(isTrustedUrl('https://www.mod.gov.eg/ModWebSite/')).toBe(false);
    expect(isTrustedUrl('https://tagned.mod.gov.eg/392cetificate.aspx')).toBe(true);
  });
});
