import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');
const layout = readFileSync(resolve(process.cwd(), 'src/app/layout.tsx'), 'utf8');

// The iPhone app draws the page under the status bar. Without these, the logo and the language button sit behind the clock.
// Screen readers and search engines read the language off <html>, so an Arabic page must say so there.
describe('the page says its own language on <html>', () => {
  it('reads the language the proxy passed on, and falls back to English', () => {
    expect(layout).toMatch(/<html lang=\{lang\}/);
    expect(layout).toMatch(/headers\(\)/);
    expect(layout).toContain('PAGE_LANGUAGE_HEADER');
    expect(layout).not.toMatch(/<html lang="en"/);
    expect(layout).toContain('<HtmlLang />');
  });

  it('does not read request headers in the app build, which has no server', () => {
    expect(layout).toMatch(/nativeBuild \? 'en'/);
  });
});

describe('the store apps leave room for the status bar', () => {
  it('asks for the full screen only in the app build, so the website is unchanged', () => {
    expect(layout).toMatch(/nativeBuild\s*=\s*process\.env\.MAAYA_NATIVE_BUILD === '1'/);
    expect(layout).toMatch(/nativeBuild \? \{[^}]*viewportFit: 'cover'/);
    expect(layout).toMatch(/data-native=\{nativeBuild \? 'true' : undefined\}/);
  });

  it('pads the page by the status bar and shortens the app by the same amount', () => {
    expect(styles).toMatch(/html\[data-native\] \{ padding-block-start: env\(safe-area-inset-top\); \}/);
    expect(styles).toMatch(/html\[data-native\] \.app \{ height: calc\(100vh - env\(safe-area-inset-top\)\); height: calc\(100dvh - env\(safe-area-inset-top\)\); \}/);
  });

  it('puts nothing for the status bar on the website rules', () => {
    const outside = styles.replace(/html\[data-native\][^\n]*\n/g, '');
    expect(outside).not.toMatch(/safe-area-inset-top/);
  });
});
