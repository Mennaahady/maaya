// Draws the store icon and splash source images from public/maaya-mark.svg. Then run: npx capacitor-assets generate --android --ios --iconBackgroundColor '#FEF9EF' --splashBackgroundColor '#FEF9EF'
import sharp from 'sharp';
const svg = 'public/maaya-mark.svg';
const cream = { r: 254, g: 249, b: 239, alpha: 1 };
async function mark(width) { return sharp(svg, { density: 600 }).resize({ width }).png().toBuffer(); }
async function place(size, width, background, out) {
  const buf = await mark(width);
  const meta = await sharp(buf).metadata();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: buf, left: Math.round((size - meta.width) / 2), top: Math.round((size - meta.height) / 2) }])
    .png().toFile(out);
}
(async () => {
  await place(1024, 720, cream, 'resources/icon-only.png');
  await place(1024, 560, { r: 0, g: 0, b: 0, alpha: 0 }, 'resources/icon-foreground.png');
  await place(2732, 980, cream, 'resources/splash.png');
  await place(2732, 980, cream, 'resources/splash-dark.png');
  console.log('masters ok');
})();
