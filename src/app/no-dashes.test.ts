// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
  const path = join(folder, entry.name);
  if (entry.isDirectory()) return files(path);
  return /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
});

const isComment = (line: string) => /^\s*(\/\/|\/\*|\*|\{\/\*)/.test(line);

describe('text people read', () => {
  it('has no long dashes, in the app or in the browser tab', () => {
    const found = files('src').flatMap(path => readFileSync(path, 'utf8').split('\n')
      .map((line, index) => ({ line, at: `${path}:${index + 1}` }))
      .filter(({ line }) => !isComment(line) && /[—–]/.test(line))
      .map(({ at }) => at));
    expect(found).toEqual([]);
  });
});
