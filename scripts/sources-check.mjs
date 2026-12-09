// Opens every official page the steps are built on and says which ones changed since the last saved copy.
//   npm run sources:check                 read all pages, print what changed
//   npm run sources:check -- --only text  only pages whose address contains "text"
//   npm run sources:check -- --accept     after reading the changed pages, save their new text as the reference
// It never edits a procedure, a check date or a review-by day. Run it on your own computer: the portal's bot
// protection may block cloud machines.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = resolve(root, 'data/source-snapshots.json');
const args = process.argv.slice(2);
const accept = args.includes('--accept');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : '';
const today = new Date().toISOString().slice(0, 10);

const vite = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
  resolve: { alias: { '@': resolve(root, 'src') } },
  optimizeDeps: { noDiscovery: true, include: [] },
});
const { catalog } = await vite.ssrLoadModule('/src/lib/procedures/catalog.ts');
const { sourcePages } = await vite.ssrLoadModule('/src/lib/sources/pages.ts');
const { cleanText, compareToSaved, renderReport } = await vite.ssrLoadModule('/src/lib/sources/snapshot.ts');
await vite.close();

const pages = sourcePages(catalog).filter(page => page.url.includes(only));
const saved = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const first = Object.keys(saved).length === 0;

const browser = await chromium.launch();
const context = await browser.newContext({ locale: 'ar-EG', userAgent: undefined });

async function read(url) {
  const page = await context.newPage();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    // The portal draws its pages by script: wait until the amount of text stops growing (at most 12 seconds).
    let last = -1;
    for (let i = 0; i < 16; i += 1) {
      await page.waitForTimeout(750);
      const size = await page.evaluate(() => (document.body ? document.body.innerText.length : 0));
      if (size > 0 && size === last) break;
      last = size;
    }
    const raw = await page.evaluate(() => {
      for (const element of document.querySelectorAll('script, style, noscript, svg, nav, header, footer')) element.remove();
      return document.body ? document.body.innerText : '';
    });
    return { url, ok: true, text: cleanText(raw) };
  } catch (error) {
    return { url, ok: false, error: String(error.message ?? error).split('\n')[0].slice(0, 120) };
  } finally {
    await page.close();
  }
}

const results = [];
const queue = [...pages];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let page = queue.shift(); page; page = queue.shift()) {
    let result = await read(page.url);
    if (!result.ok) result = await read(page.url);
    results.push(result);
    process.stderr.write(`${result.ok ? 'read' : 'FAILED'} ${page.url.slice(0, 90)}\n`);
  }
}));
await browser.close();

const comparisons = results.map(result => compareToSaved(saved[result.url], result));
console.log(`\n${renderReport(comparisons.sort((a, b) => a.url.localeCompare(b.url)))}`);

const next = { ...saved };
for (const result of results) {
  const status = comparisons.find(item => item.url === result.url).status;
  if (status === 'new') next[result.url] = { text: result.text, readAt: today, baseline: true };
  if (status === 'changed' && accept) next[result.url] = { text: result.text, readAt: today, baseline: false };
}
const sorted = Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)));
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `${JSON.stringify(sorted, null, 1)}\n`);
if (first) console.log('First run: saved the pages as a starting copy, marked "baseline". It is not a person’s reading.');
if (accept) console.log('Saved the new text of every changed page as the reference.');
process.exitCode = comparisons.some(item => item.status === 'changed' || item.status === 'unreadable') ? 1 : 0;
