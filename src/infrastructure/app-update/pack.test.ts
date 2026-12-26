// @vitest-environment node
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';
import { packBundle } from '../../../scripts/pack-bundle.mjs';

const made: string[] = [];
const temp = () => { const dir = mkdtempSync(path.join(tmpdir(), 'maaya-pack-')); made.push(dir); return dir; };
afterEach(() => made.splice(0).forEach(dir => rmSync(dir, { recursive: true, force: true })));

describe('publishing the app pages', () => {
  it('zips the built pages from their root and describes them', () => {
    const out = temp();
    const dest = path.join(temp(), 'app-update');
    mkdirSync(path.join(out, 'privacy'));
    writeFileSync(path.join(out, 'index.html'), 'home');
    writeFileSync(path.join(out, 'privacy', 'index.html'), 'privacy');

    const manifest = packBundle({ out, dest, builtAt: 1_800_000_123_456, minBuild: { android: 4, ios: 9 } });

    expect(manifest).toEqual({ builtAt: 1_800_000_123_456, version: '1.0.1800000123456', url: '/app-update/1800000123456.zip', checksum: expect.any(String), minBuild: { android: 4, ios: 9 } });
    expect(JSON.parse(readFileSync(path.join(dest, 'latest.json'), 'utf8'))).toEqual(manifest);
    const zip = readFileSync(path.join(dest, '1800000123456.zip'));
    expect(createHash('sha256').update(zip).digest('hex')).toBe(manifest.checksum);
    const files = unzipSync(zip);
    expect(Object.keys(files).sort()).toEqual(['index.html', 'privacy/index.html']);
    expect(strFromU8(files['privacy/index.html'])).toBe('privacy');
    expect(readdirSync(dest).sort()).toEqual(['1800000123456.zip', 'latest.json']);
  });

  it('refuses a folder that holds no app', () => {
    expect(() => packBundle({ out: temp(), dest: temp(), builtAt: 1, minBuild: { android: 4, ios: 9 } })).toThrow(/index\.html/);
  });
});
