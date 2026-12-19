// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const INK = [55, 17, 68];
const CREAM = [254, 249, 239];

async function pixels(file: string) {
  const { data, info } = await sharp(resolve(process.cwd(), file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => Array.from(data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4));
  return { data, info, at };
}

/** Within a few steps, since resizing and PNG palettes shift a colour slightly. */
function near(pixel: number[], colour: number[]) {
  colour.forEach((value, i) => expect(Math.abs(pixel[i] - value)).toBeLessThanOrEqual(4));
}

describe('The Ma’aya mark', () => {
  const svg = read('public/maaya-mark.svg');

  it('is a lowercase m with a route inside it, under an apostrophe for a sun, on ink', () => {
    expect(svg).toContain('viewBox="0 0 360 360"');
    expect(svg).toMatch(/<rect[^>]*fill="#371144"/);
    // The letter, then the route that starts at its left foot and stays inside it.
    expect(svg).toMatch(/d="M62 292V206C62 140 158 140 158 206V292[^"]*"[^>]*stroke="#FEF9EF"/);
    expect(svg).toMatch(/d="M62 292V206C62 140 158 140 158 206C[^"]*252 176"[^>]*stroke="#F36C51"/);
    expect(svg).toMatch(/<path[^>]*fill="#FDC763"/);
    // The sun is the apostrophe alone: no second sun-yellow stop competes with it.
    expect(svg.match(/#FDC763/g)).toHaveLength(1);
  });

  it('sits in a middle button of its own ink, so it is not a box inside a box', () => {
    const styles = read('src/app/globals.css');
    // No outline of another colour: a cream one vanished into the cream page above the bar and left the arch looking bitten.
    expect(styles).toMatch(/\.tab\.is-agent \.tab-icon \{[^}]*background: var\(--ink\);[^}]*border: 0;/);
    // The mark's square has less rounded corners than the arch, so unclipped it pokes out of the shoulder as a bump.
    expect(styles).toMatch(/\.tab\.is-agent \.tab-icon \{[^}]*overflow: hidden;/);
    // The wide screen's side bar already carries the mark at the top, so this row shows a plain icon (asked 2026-12-08).
    expect(styles).toMatch(/\.tab\.is-agent \.agent-mark \{ display: none; \}/);
  });

  it('is given a square place wherever the app shows it', () => {
    for (const file of ['src/components/home-screen.tsx', 'src/components/get-app.tsx']) {
      const images = read(file).match(/<img[^>]*src="\/maaya-mark\.svg"[^>]*>/g) ?? [];
      expect(images.length).toBeGreaterThan(0);
      for (const image of images) expect(image).toContain('width={360} height={360}');
    }
  });
});

describe('The app icons and splash screens', () => {
  it('fill the iPhone icon with ink to its corners, with nothing see-through', async () => {
    for (const file of ['resources/icon-only.png', 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png']) {
      const { at, info } = await pixels(file);
      near(at(2, 2), INK);
      near(at(info.width - 3, info.height - 3), INK);
      expect(at(2, 2)[3]).toBe(255);
    }
  });

  it('keep the whole mark inside the part of an Android icon that every launcher shows', async () => {
    const { data, info } = await pixels('resources/icon-foreground.png');
    const middle = info.width / 2;
    let farthest = 0;
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 8) farthest = Math.max(farthest, Math.hypot(x - middle, y - middle));
    }
    // The launcher insets this image to 72 of its 108 units, and only a circle 66 across is sure to show.
    expect(farthest).toBeGreaterThan(info.width * 0.3);
    expect(farthest).toBeLessThanOrEqual(info.width * (33 / 72));
    near((await pixels('resources/icon-background.png')).at(2, 2), INK);
    const generated = await pixels('android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_background.png');
    near(generated.at(generated.info.width >> 1, 2), INK);
  });

  it('open on cream with the mark in the middle', async () => {
    for (const file of ['resources/splash.png', 'android/app/src/main/res/drawable-port-xxxhdpi/splash.png']) {
      const { at, info } = await pixels(file);
      near(at(2, 2), CREAM);
      // Left of the letter and above its humps is the mark's own ink ground.
      near(at(Math.round(info.width / 2), Math.round(info.height / 2 - Math.min(info.width, info.height) * 0.08)), INK);
    }
  });

  it('are redrawn with the same icon colour the notes give', () => {
    expect(read('docs/STORE_BUILD.md')).toContain("--iconBackgroundColor '#371144' --splashBackgroundColor '#FEF9EF'");
  });
});
