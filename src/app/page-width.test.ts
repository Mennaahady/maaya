import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');

describe('the page never moves sideways', () => {
  it('clips the page at the window edge, so a swipe left or right on a touchpad has nothing to drag into view', () => {
    expect(styles).toMatch(/^html \{[^}]*overflow-x: clip;/m);
  });

  it('keeps a sideways swipe from turning into the browser’s back and forward gestures', () => {
    expect(styles).toMatch(/^html \{[^}]*overscroll-behavior-x: none;/m);
  });

  it('keeps Google’s sign-in button out of sight until it is drawn properly', () => {
    expect(styles).toMatch(/\.google-button\[data-ready="false"\]\s*\{[^}]*visibility: hidden;/);
  });
});
