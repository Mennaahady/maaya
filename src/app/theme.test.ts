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

describe('the map', () => {
  it('keeps its layers to itself, so they cannot cover the bottom bar', () => {
    expect(styles).toMatch(/\.places-map-wrap \{[^}]*isolation: isolate/);
  });
});
