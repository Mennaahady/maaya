// The office evidence worksheet.
//   npm run offices:worksheet            write docs/prelaunch/office-evidence.csv from what the catalog states
//   npm run offices:check -- <file.csv>  dry run: say what in a filled file is wrong or could be published
// Neither publishes anything: a person adds checked facts to the code in a reviewed change.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'docs/prelaunch/office-evidence.csv');
const [mode, file] = process.argv.slice(2);

const vite = await createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, resolve: { alias: { '@': resolve(root, 'src') } }, optimizeDeps: { noDiscovery: true, include: [] } });
const { findProcedure } = await vite.ssrLoadModule('/src/knowledge/procedures/catalog.ts');
const { worksheetRows, worksheetCsv, parseWorksheet, validateEvidence } = await vite.ssrLoadModule('/src/features/offices/evidence.ts');
await vite.close();

if (mode === 'write') {
  if (existsSync(out) && !process.argv.includes('--force')) {
    console.error(`${out} exists. A person may have filled it in; add --force to overwrite it.`);
    process.exit(1);
  }
  const rows = worksheetRows(id => findProcedure(id) ?? null);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, worksheetCsv(rows));
  console.log(`${rows.length} rows written to ${out}; ${rows.filter(row => row.status === 'awaiting').length} still need checking.`);
} else if (mode === 'check' && file) {
  const rows = parseWorksheet(readFileSync(resolve(file), 'utf8'));
  const problems = validateEvidence(rows);
  for (const problem of problems) console.error(problem);
  const ready = rows.filter(row => row.status !== 'awaiting').length;
  console.log(`Dry run: ${rows.length} rows, ${ready} with evidence, ${problems.length} problems. Nothing was published.`);
  process.exit(problems.length ? 1 : 0);
} else {
  console.error('Use: write, or check <file.csv>');
  process.exit(1);
}
