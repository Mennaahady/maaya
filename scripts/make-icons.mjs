// Draws the store icon and splash source images from public/maaya-mark.svg. Then run: npx capacitor-assets generate --android --ios --iconBackgroundColor '#371144' --splashBackgroundColor '#FEF9EF'
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
const mark = readFileSync('public/maaya-mark.svg', 'utf8');
// Icons are cut to shape by each phone, so they get the ground square to the edges and the art without its rounded tile.
const art = mark.replace(/\s*<rect id="ground"[^>]*\/>/, '');
if (art === mark) throw new Error('the mark has no ground to take off');
const ink = { r: 55, g: 17, b: 68, alpha: 1 };
const cream = { r: 254, g: 249, b: 239, alpha: 1 };
const clear = { r: 0, g: 0, b: 0, alpha: 0 };
async function place(size, width, background, drawing, out) {
  const canvas = sharp({ create: { width: size, height: size, channels: 4, background } });
  const layers = [];
  if (drawing) {
    const buf = await sharp(Buffer.from(drawing), { density: 600 }).resize({ width }).png().toBuffer();
    const meta = await sharp(buf).metadata();
    layers.push({ input: buf, left: Math.round((size - meta.width) / 2), top: Math.round((size - meta.height) / 2) });
  }
  await canvas.composite(layers).png().toFile(out);
}
// 940 keeps the art inside a round cut of the plain icon, 800 inside the circle every Android launcher shows.
await place(1024, 940, ink, art, 'resources/icon-only.png');
await place(1024, 800, clear, art, 'resources/icon-foreground.png');
await place(1024, 0, ink, null, 'resources/icon-background.png');
await place(2732, 760, cream, mark, 'resources/splash.png');
await place(2732, 760, cream, mark, 'resources/splash-dark.png');
console.log('masters ok');
