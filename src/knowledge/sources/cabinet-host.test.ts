import { describe, expect, it } from 'vitest';
import { isTrustedUrl } from './allowlist';

describe('the Egyptian Cabinet site', () => {
  it('is trusted on https, with or without www, and nothing that only looks like it', () => {
    expect(isTrustedUrl('https://cabinet.gov.eg/Meeting/Details/11854')).toBe(true);
    expect(isTrustedUrl('https://www.cabinet.gov.eg/News/Details/67426')).toBe(true);
    expect(isTrustedUrl('http://cabinet.gov.eg/Meeting/Details/11854')).toBe(false);
    expect(isTrustedUrl('https://cabinet.gov.eg.evil.example/Meeting/Details/11854')).toBe(false);
    expect(isTrustedUrl('https://notcabinet.gov.eg/Meeting/Details/11854')).toBe(false);
  });
});
