// Opens every official page the steps are built on and says which ones changed since the last saved copy.
//   npm run sources:check                 read all pages, print what changed
//   npm run sources:check -- --only text  only pages whose address contains "text"
//   npm run sources:check -- --accept     after reading the changed pages, save their new text as the reference
// It writes data/source-reviews/<date>.md when a page changed or could not be read (exit 1 changed, 2 unreadable).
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
const { catalog } = await vite.ssrLoadModule('/src/knowledge/procedures/catalog.ts');
const { sourcePages } = await vite.ssrLoadModule('/src/knowledge/sources/pages.ts');
const { cleanText, commonLines, compareToSaved, MIN_READABLE, renderReport, renderReview, reviewExit } = await vite.ssrLoadModule('/src/knowledge/sources/snapshot.ts');
await vite.close();

const pages = sourcePages(catalog).filter(page => page.url.includes(only));
const saved = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const first = Object.keys(saved).length === 0;

const browser = await chromium.launch();
const context = await browser.newContext({ locale: 'ar-EG', userAgent: undefined });

// Runs in the page. It reads the text nodes, not innerText, so answers folded away in an accordion are included,
// and it changes nothing on the page. Menus, headers and footers are skipped. Each line is the text of one block,
// so a link or a bold word in the middle of a sentence does not split it.
const EXTRACT = `(() => {
  const skip = 'script, style, noscript, svg, nav, header, footer';
  const root = document.querySelector('main') || document.body;
  if (!root) return '';
  const blocks = new Map();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: node => (node.parentElement && node.parentElement.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    let owner = node.parentElement;
    while (owner && owner !== root && ['inline', 'contents'].includes(getComputedStyle(owner).display)) owner = owner.parentElement;
    blocks.set(owner, (blocks.get(owner) || '') + node.textContent);
  }
  return [...blocks.values()].join(String.fromCharCode(10));
})()`;

async function read(url) {
  const page = await context.newPage();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    // Pages draw and fill themselves by script: wait until the amount of text has stopped growing for three
    // looks in a row (at most about 15 seconds).
    let last = -1;
    let steady = 0;
    for (let i = 0; i < 20 && steady < 3; i += 1) {
      await page.waitForTimeout(750);
      const size = (await page.evaluate(EXTRACT)).length;
      steady = size > 0 && size === last ? steady + 1 : 0;
      last = size;
    }
    const raw = await page.evaluate(EXTRACT);
    return { url, ok: true, text: cleanText(raw) };
  } catch (error) {
    return { url, ok: false, error: String(error.message ?? error).split('\n')[0].slice(0, 120) };
  } finally {
    await page.close();
  }
}

const results = [];
const queue = [...pages];
// Three at a time, so a government portal is not hit hard: it has refused connections when asked too fast.
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let page = queue.shift(); page; page = queue.shift()) {
    let result = await read(page.url);
    // A failure or an empty shell is tried once more: some pages are slow to draw on the first visit.
    if (!result.ok || result.text.length < MIN_READABLE) result = await read(page.url);
    // A page that looks changed is read once more and only the lines both visits show are kept: a menu that
    // loads on one visit and not the next is not a change. Pages that did not change are read once.
    if (compareToSaved(saved[result.url], result).status === 'changed') {
      const again = await read(page.url);
      if (again.ok) result = { ...result, text: commonLines(result.text, again.text) };
    }
    results.push(result);
    process.stderr.write(`${result.ok ? 'read' : 'FAILED'} ${page.url.slice(0, 90)}
`);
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
// A dated copy to work through, only when there is something to look at.
if (reviewExit(comparisons)) {
  const review = resolve(root, `data/source-reviews/${today}.md`);
  mkdirSync(dirname(review), { recursive: true });
  writeFileSync(review, renderReview(comparisons, today));
  console.log(`Review file: ${review}`);
}
process.exitCode = reviewExit(comparisons);
