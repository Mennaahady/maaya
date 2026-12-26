import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HtmlLang } from './html-lang';

const navigation = vi.hoisted(() => ({ pathname: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname }));

const lang = () => document.documentElement.lang;

beforeEach(() => { document.documentElement.lang = 'en'; });
afterEach(() => { navigation.pathname = '/'; document.documentElement.lang = ''; });

// The root layout stays in place when a reader clicks from page to page, so <html lang> is fixed on the first load.
describe('keeping <html lang> in step with the page after a click', () => {
  it('says Arabic once the reader lands on an Arabic page', () => {
    navigation.pathname = '/ar/guides/residence-permit-appointment';
    render(<HtmlLang />);
    expect(lang()).toBe('ar');
  });

  it('says English again when the reader goes back to an English page', () => {
    document.documentElement.lang = 'ar';
    navigation.pathname = '/guides/residence-permit-appointment';
    render(<HtmlLang />);
    expect(lang()).toBe('en');
  });

  it('leaves the home page alone, which sets its own language from the reader’s choice', () => {
    document.documentElement.lang = 'ar';
    navigation.pathname = '/';
    render(<HtmlLang />);
    expect(lang()).toBe('ar');
  });
});
