// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Google Search Console checks that this file stays on the site, so it must not be removed or changed. */
describe('Google Search Console ownership file', () => {
  const files = readdirSync(join(process.cwd(), 'public')).filter(name => /^google[0-9a-f]+\.html$/.test(name));

  it('is there, once', () => {
    expect(files).toEqual(['google4707abcffd422858.html']);
  });

  it('says its own name, as Google expects', () => {
    for (const name of files) expect(readFileSync(join(process.cwd(), 'public', name), 'utf8').trim()).toBe(`google-site-verification: ${name}`);
  });
});
