// @vitest-environment node
/**
 * The proof that a locked website sends no locked text. It is skipped unless told what to read:
 *   LOCKED_BUILD_DIR=<a folder built with STEPS_NEED_PLUS=1>   or   LOCKED_SITE=https://maayaapp.com
 * and, the other way round, that the phone apps lose nothing:
 *   NATIVE_BUILD_DIR=<a folder where `npm run build:native` ran>
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalog } from './catalog';
import { previewProcedure } from './preview';

const folder = process.env.LOCKED_BUILD_DIR;
const site = process.env.LOCKED_SITE?.replace(/\/$/, '');
const phone = process.env.NATIVE_BUILD_DIR;

/** The longest stretch of a sentence that no build step or HTML page would escape. */
const stretch = (text: string) => text.split(/["'\\`&<>\n]/).sort((a, b) => b.length - a.length)[0] ?? '';
const decoded = (text: string) => text.replace(/\\u([0-9a-fA-F]{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16)));

const open = JSON.stringify(catalog.map(previewProcedure));
const locked = catalog.filter(procedure => previewProcedure(procedure).locked).flatMap(procedure => [
  ...procedure.steps.slice(1).map(step => step.text),
  ...procedure.fees.map(fee => fee.label),
  ...procedure.notEstablished,
  ...procedure.sources.map(source => source.scope),
].flatMap(text => [text.en, text.ar]).map(text => ({ service: procedure.id, text: stretch(text) })))
  .filter(item => item.text.length >= 30 && !open.includes(item.text));

/** Text that must be there, so the check cannot pass by reading nothing. */
const control = catalog.find(procedure => procedure.id === 'residence-apply')!.steps[0].text;
const controls = [stretch(control.en), stretch(control.ar)];

type Read = { scripts: string; pages: string };

const files = (root: string, ends: RegExp): string[] => (!existsSync(root) ? [] : readdirSync(root, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? files(join(root, entry.name), ends) : ends.test(entry.name) ? [readFileSync(join(root, entry.name), 'utf8')] : []));

function readBuild(root: string): Read {
  return { scripts: files(join(root, '.next', 'static'), /\.js$/).join('\n'), pages: files(join(root, '.next', 'server', 'app'), /\.(html|rsc)$/).join('\n') };
}

async function readSite(origin: string): Promise<Read> {
  const get = async (path: string) => (await fetch(new URL(path, origin))).text();
  const guides = catalog.filter(procedure => procedure.audiences.some(audience => audience !== 'egyptian')).map(procedure => procedure.id);
  const paths = ['/', '/guides', '/ar/guides', ...guides.flatMap(id => [`/guides/${id}`, `/ar/guides/${id}`])];
  const pages = await Promise.all(paths.map(get));
  const sources = [...new Set(pages.flatMap(page => [...page.matchAll(/<script[^>]+src="([^"]+)"/g)].map(match => match[1])))];
  return { scripts: (await Promise.all(sources.map(get))).join('\n'), pages: pages.join('\n') };
}

describe.skipIf(!folder && !site)('a locked website', () => {
  it('sends no later step, fee or source note to a visitor', async () => {
    const read = folder ? readBuild(folder) : await readSite(site!);
    const scripts = decoded(read.scripts);
    const all = scripts + decoded(read.pages);
    for (const text of controls) expect(scripts.includes(text), `the open first step was not found: ${text}`).toBe(true);
    const found = locked.filter(item => all.includes(item.text)).map(item => `${item.service}: ${item.text}`);
    expect(found.slice(0, 10), `${found.length} locked passages reach a visitor`).toEqual([]);
  }, 120000);
});

describe.skipIf(!phone)('the phone app build', () => {
  it('carries every later step, fee and source note', () => {
    // Some sentences are put together when the app runs, so no build holds them whole. Those written out in the
    // catalog's own files must all be there.
    const source = decoded(files(join(process.cwd(), 'src', 'lib', 'procedures'), /(?<!\.test)\.ts$/).join('\n'));
    const written = locked.filter(item => source.includes(item.text));
    expect(written.length).toBeGreaterThan(1000);
    const scripts = decoded(files(join(phone!, 'out'), /\.js$/).join('\n'));
    const missing = written.filter(item => !scripts.includes(item.text)).map(item => `${item.service}: ${item.text}`);
    expect(missing.slice(0, 10), `${missing.length} of ${written.length} passages are missing`).toEqual([]);
  }, 120000);
});
