/** What each top folder of src may load. A rule broken here is a boundary being lost, not a style point. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(process.cwd(), 'src');
const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
  .map(file => file.replaceAll('\\', '/'))
  .filter(file => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file));

/** What a file loads when it runs. Types vanish in the build, so `import type` does not count. */
const loads = (file: string) => [...readFileSync(join(root, file), 'utf8').matchAll(/^(?:import|export)(?!\s+type\b)[^;]*?from\s+'([^']+)'|import\(\s*'([^']+)'\s*\)/gm)]
  .map(match => match[1] ?? match[2]);

const breaking = (folder: string, forbidden: RegExp) => files
  .filter(file => file.startsWith(`${folder}/`))
  .flatMap(file => loads(file).filter(spec => forbidden.test(spec)).map(spec => `${file} loads ${spec}`));

describe('the layers of src', () => {
  it('has something in each of them', () => {
    for (const folder of ['knowledge', 'ai', 'features', 'infrastructure', 'shared', 'components', 'app']) {
      expect(files.some(file => file.startsWith(`${folder}/`)), folder).toBe(true);
    }
  });

  it('keeps reviewed content free of models, servers and screens', () => {
    expect(breaking('knowledge', /^@\/(ai|infrastructure|components|app)\/|^@anthropic-ai|^@supabase/)).toEqual([]);
  });

  it('keeps shared code at the bottom, loading no other layer', () => {
    expect(breaking('shared', /^@\/(ai|knowledge|features|infrastructure|components|app)\//)).toEqual([]);
  });

  it('keeps screens out of everything under them', () => {
    for (const folder of ['ai', 'knowledge', 'features', 'infrastructure', 'shared']) {
      expect(breaking(folder, /^@\/(components|app)\//), folder).toEqual([]);
    }
  });

  it('loads a model provider’s library in one adapter only', () => {
    const users = files.filter(file => loads(file).some(spec => spec.startsWith('@anthropic-ai')));
    expect(users).toEqual(['ai/providers/anthropic.ts']);
  });
});
