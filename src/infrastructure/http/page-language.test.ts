// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from '@/proxy';
import { pageLanguage, PAGE_LANGUAGE_HEADER } from './page-language';

describe('pageLanguage', () => {
  it('says Arabic for the Arabic pages', () => {
    expect(pageLanguage('/ar')).toBe('ar');
    expect(pageLanguage('/ar/')).toBe('ar');
    expect(pageLanguage('/ar/feedback')).toBe('ar');
    expect(pageLanguage('/ar/guides/residence-permit-appointment')).toBe('ar');
  });

  it('says English for everything else, including paths that only start with the letters ar', () => {
    expect(pageLanguage('/')).toBe('en');
    expect(pageLanguage('/feedback')).toBe('en');
    expect(pageLanguage('/guides/residence-permit-appointment')).toBe('en');
    expect(pageLanguage('/arabic')).toBe('en');
    expect(pageLanguage('/q/ar')).toBe('en');
  });
});

// Next.js hands a header the proxy sets on to the page as x-middleware-request-<name>.
const passedOn = (path: string) => proxy(new NextRequest(`https://maayaapp.com${path}`)).headers.get(`x-middleware-request-${PAGE_LANGUAGE_HEADER}`);

describe('the proxy tells the page which language it is in', () => {
  it('passes ar on for an Arabic page', () => {
    expect(passedOn('/ar/guides')).toBe('ar');
    expect(passedOn('/ar/feedback')).toBe('ar');
  });

  it('passes en on for an English page', () => {
    expect(passedOn('/')).toBe('en');
    expect(passedOn('/guides')).toBe('en');
  });
});
