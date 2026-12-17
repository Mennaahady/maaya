// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');

/** The upload key and its passwords must never reach the repository. */
describe('Android release signing', () => {
  const gradle = read('android/app/build.gradle');
  const names = ['MAAYA_UPLOAD_STORE_FILE', 'MAAYA_UPLOAD_STORE_PASSWORD', 'MAAYA_UPLOAD_KEY_ALIAS', 'MAAYA_UPLOAD_KEY_PASSWORD'];

  it('takes the key and passwords from the environment only', () => {
    for (const name of names) expect(gradle).toContain(name);
    expect(gradle).toContain('System.getenv');
    expect(gradle).not.toMatch(/(storePassword|keyPassword|keyAlias|storeFile)\s*=?\s*(file\()?["']/);
  });

  it('keeps key files out of the repository', () => {
    const ignored = read('.gitignore').split(/\r?\n/);
    expect(ignored).toContain('*.jks');
    expect(ignored).toContain('*.keystore');
  });
});
