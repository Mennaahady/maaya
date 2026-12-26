// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../capacitor.config';
import pkg from '../../../package.json';
import appEnv from './app-env.json';
import shell from './shell.json';

describe('what the installed app can run', () => {
  it('lists every native plugin, so a new one forces a new store build before pages that use it go out', () => {
    const native = Object.keys(pkg.dependencies).filter(name => /^@(capacitor|capgo)\//.test(name)).sort();
    // Added a plugin? Add it here and raise minBuild to the first store build that contains it.
    expect(shell.plugins).toEqual(native);
    expect(shell.minBuild.android).toBeGreaterThan(3);
    expect(shell.minBuild.ios).toBeGreaterThan(8);
  });

  it('sends nothing to Capgo and checks nothing by itself', () => {
    expect(config.plugins?.CapacitorUpdater).toMatchObject({ autoUpdate: 'off', statsUrl: '', updateUrl: '', channelUrl: '', autoDeleteFailed: false });
  });

  it('builds the published pages with the same public values as the iPhone build', () => {
    const codemagic = readFileSync('codemagic.yaml', 'utf8');
    for (const [name, value] of Object.entries(appEnv)) {
      expect(codemagic.match(new RegExp(`^\\s+${name}: (.+?)\\s*$`, 'm'))?.[1], name).toBe(value);
    }
  });
});
