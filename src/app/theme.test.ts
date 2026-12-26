import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');

describe('visual palette', () => {
  it('uses the approved Ahwa handoff colors and tokens', () => {
    expect(styles).toMatch(/--cream:\s*#FEF9EF;/i);
    expect(styles).toMatch(/--ink:\s*#371144;/i);
    expect(styles).toMatch(/--plum:\s*#782679;/i);
    expect(styles).toMatch(/--coral:\s*#F36C51;/i);
    expect(styles).toMatch(/--orange:\s*#FD9C5F;/i);
    expect(styles).toMatch(/--sun:\s*#FDC763;/i);
    expect(styles).toMatch(/--coral-deep:\s*#B94029;/i);
    expect(styles).toMatch(/--lilac:\s*#F1E2F1;/i);
    expect(styles).toMatch(/--warm:\s*#FDEBDD;/i);
    expect(styles).toMatch(/--hair:\s*#EADCC9;/i);
    expect(styles).toMatch(/--muted:\s*#6B4A72;/i);
  });
});

describe('the language menu on the side rail', () => {
  // The rail paints the closed select ink, and the open list takes that colour. Ink text on it is unreadable.
  it('gives every row its own background as well as its text colour', () => {
    const rule = /\.language-picker select option \{([^}]*)\}/.exec(styles)?.[1] ?? '';
    expect(rule).toMatch(/color: var\(--ink\)/);
    expect(rule).toMatch(/background: var\(--cream\)/);
  });
});

describe('the home heading', () => {
  it('sits beside the ask box only where both fit, so it is never squeezed', () => {
    // What a wide screen takes from the hero: the side rail, the stage padding, the hero padding and a scrollbar.
    const around = 296 + 80 + 80 + 17;
    const twoColumns = /@media \(min-width: (\d+)px\) \{\s*\.hero \{[^}]*grid-template-columns: minmax\((\d+)px, 1fr\) minmax\((\d+)px, \d+px\); gap: (\d+)px/.exec(styles);
    expect(twoColumns).not.toBeNull();
    const [from, heading, ask, gap] = twoColumns!.slice(1).map(Number);
    expect(heading).toBeGreaterThanOrEqual(300);
    expect(from - around).toBeGreaterThanOrEqual(heading + gap + ask);
  });
});

describe('the bottom bar on phones', () => {
  // A bar fixed over a scrolling page moves on iPhone: with the browser's toolbar, with the keyboard, and when
  // the page changes height. So the page does not scroll. The screen between the header and the bar does.
  const phone = /@media \(max-width: 959px\) \{\n([\s\S]*?)\n\}/.exec(styles.replace(/\r\n/g, '\n'))?.[1] ?? '';

  it('has a screen of its own height, scrolling inside itself with the bar held at the bottom', () => {
    expect(phone).toMatch(/\.app \{[^}]*flex-direction: column;[^}]*height: 100dvh;[^}]*overflow-y: auto/);
    expect(phone).toMatch(/\.tabbar \{[^}]*position: sticky/);
  });

  it('does not let the page itself scroll on the app screen, so nothing sticking out below can carry the bar with it', () => {
    expect(phone).toMatch(/html:has\(\.app\) \{ overflow: hidden; \}/);
  });

  it('is not hidden and shown again around typing, which moved it under the finger', () => {
    expect(styles).not.toMatch(/\.tabbar \{ display: none/);
  });

  // "My journeys" is longer than "Home", so in equal columns it ran nearer its edge. The end tabs sit against the padding.
  // That is a phone fix: on a wider screen the columns are roomy and the same rule spaced the five tabs unevenly.
  const narrow = /@media \(max-width: 479px\) \{\n([\s\S]*?)\n\}/.exec(styles.replace(/\r\n/g, '\n'))?.[1] ?? '';

  it('leaves the first and last tab the same room from the two edges, on a phone only', () => {
    expect(narrow).toMatch(/\.tabbar \{ padding-inline: 24px; \}/);
    expect(narrow).toMatch(/\.tab:first-child \{ justify-self: start; margin-inline-start: -8px; \}/);
    expect(narrow).toMatch(/\.tab:last-child \{ justify-self: end; margin-inline-end: -8px; \}/);
    // The end tabs shrink to their label, so padding keeps them 44px or more to press without moving the label.
    expect(narrow).toMatch(/\.tab:first-child, \.tab:last-child \{ padding-inline: 10px; \}/);
  });

  it('keeps the five tabs in equal columns on a tablet, where nothing needs pushing to the edges', () => {
    expect(phone).not.toMatch(/justify-self/);
    expect(phone).not.toMatch(/\.tabbar \{[^}]*padding-inline/);
  });

  it('keeps every label on one line, and gives up side room on the narrowest phones so two labels never touch', () => {
    expect(phone).toMatch(/\.tab \{ white-space: nowrap; \}/);
    expect(styles).toMatch(/@media \(max-width: 339px\) \{ \.tabbar \{ padding-inline: 12px; \} \}/);
  });
});

describe('the text boxes in the sharing form', () => {
  it('scroll inside themselves and cannot be dragged to a new size', () => {
    expect(styles).toMatch(/\.field textarea \{[^}]*resize: none;[^}]*overflow-y: auto/);
  });
});

describe('the star counts on a place', () => {
  it('never break between a number of stars and its count on a narrow phone', () => {
    expect(styles).toMatch(/\.star-counts span \{[^}]*white-space: nowrap/);
  });
});

describe('the map', () => {
  it('keeps its layers to itself, so they cannot cover the bottom bar', () => {
    expect(styles).toMatch(/\.places-map-wrap \{[^}]*isolation: isolate/);
  });
});

describe('the side bar on wide screens', () => {
  const wide = /@media \(min-width: 960px\) \{\n {2}\.app \{([\s\S]*?)\n\}/.exec(styles.replace(/\r\n/g, '\n'))?.[1] ?? '';

  it('lines each icon up with its name', () => {
    expect(wide).toMatch(/\.tab \{[^}]*align-items: center/);
    expect(wide).toMatch(/\.tab \.tab-icon \{[^}]*width: 40px/);
  });

  it('puts the logo straight on the bar, with no cream shape behind the logo or the assistant', () => {
    expect(wide).not.toMatch(/\.brand \{[^}]*background/);
    expect(wide).not.toMatch(/\.tab\.is-agent \{[^}]*background: var\(--cream\)/);
  });

  it('is built like the rest of the app: a flat plum arch with no gradient and no blurred shadow', () => {
    expect(wide).toMatch(/\.chrome \{[^}]*background: var\(--plum\);[^}]*border-radius: 56px 56px 12px 12px/);
    expect(wide).not.toMatch(/gradient/);
    for (const [, shadows] of wide.matchAll(/box-shadow: ([^;}]+)/g)) {
      for (const shadow of shadows.split(/,(?![^(]*\))/)) {
        const blur = shadow.replace(/rgba?\([^)]*\)|var\([^)]*\)|inset/g, '').trim().split(/\s+/)[2] ?? '0';
        expect(parseFloat(blur), shadows).toBe(0);
      }
    }
  });

  it('keeps partners and language at the foot of the bar', () => {
    expect(wide).toMatch(/\.topbar-actions \{[^}]*order: 3;[^}]*margin: auto 0 0/);
  });
});
