import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from './manifest';

const path = (file: string) => resolve(process.cwd(), file);
const text = (file: string) => readFileSync(path(file), 'utf8').replace(/\r\n/g, '\n');

describe('the logo in a browser', () => {
  it('is the tab icon, the saved-to-home-screen icon and the picture on a shared link', () => {
    expect(text('src/app/icon.svg')).toBe(text('public/maaya-mark.svg'));
    for (const file of ['src/app/favicon.ico', 'src/app/apple-icon.png', 'src/app/opengraph-image.png', 'src/app/opengraph-image.alt.txt']) expect(existsSync(path(file)), file).toBe(true);
  });

  it('is what a phone installs from the website', () => {
    const { name, icons } = manifest();
    expect(name).toBe('Ma’aya');
    expect(icons!.map(icon => icon.sizes)).toEqual(['192x192', '512x512']);
    for (const icon of icons!) expect(existsSync(path(`public${icon.src}`)), icon.src).toBe(true);
  });
});
