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

describe('the bottom bar on iPhone', () => {
  // The iPhone keyboard covers the page without moving a fixed bar, which then floats over the middle of it.
  const rule = /@supports \(-webkit-touch-callout: none\) \{\s*@media \(max-width: 959px\) \{\s*(\.app:has\([^{]+) \.tabbar \{ display: none; \}/.exec(styles);

  it('is put away while someone types, on iPhone only and only where it is a bottom bar', () => {
    expect(rule).not.toBeNull();
    expect(rule![1]).toContain('textarea:focus');
  });

  it('stays for taps on boxes and choices, which open no keyboard', () => {
    for (const type of ['checkbox', 'radio']) expect(rule![1]).toContain(`[type="${type}"]`);
    expect(rule![1]).toMatch(/input:not\([^)]*\):focus/);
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
