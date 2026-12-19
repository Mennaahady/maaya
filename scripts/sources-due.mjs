// Lists the sources whose review-by day has passed or is coming, so none drops out of answers unnoticed.
//   npm run sources:due              out of date, or due within 30 days
//   npm run sources:due -- 60        within 60 days
// It changes nothing. A review-by day is moved only by a person who has read the page again.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const days = Number(process.argv[2] ?? 30);
const day = offset => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

const vite = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, resolve: { alias: { '@': resolve(root, 'src') } }, optimizeDeps: { noDiscovery: true, include: [] } });
const { catalog } = await vite.ssrLoadModule('/src/knowledge/procedures/catalog.ts');
await vite.close();

const sources = new Map();
for (const procedure of catalog) for (const source of procedure.sources) {
  const known = sources.get(source.id) ?? { ...source, services: [] };
  known.services.push(procedure.id);
  sources.set(source.id, known);
}
const due = [...sources.values()].filter(source => source.reviewBy <= day(days)).sort((a, b) => a.reviewBy.localeCompare(b.reviewBy) || a.id.localeCompare(b.id));
const stale = due.filter(source => source.reviewBy < day(0));

console.log(`${sources.size} sources. ${stale.length} out of date and left out of answers. ${due.length - stale.length} due within ${days} days.`);
for (const date of [...new Set(due.map(source => source.reviewBy))]) {
  console.log(`\n${date}${date < day(0) ? '  OUT OF DATE' : ''}`);
  for (const source of due.filter(item => item.reviewBy === date)) console.log(`  ${source.id}  (${source.services.join(', ')})\n    ${source.url}`);
}
const unnamed = [...sources.values()].filter(source => /to be assigned/.test(source.owner ?? '')).length;
if (unnamed) console.log(`\n${unnamed} sources still have no named reviewer.`);
