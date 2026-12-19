import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../../capacitor.config';

/**
 * Apple's review (Guideline 2.5.2, build 9, 17 December 2026) rejected the iPhone app for carrying a plugin that downloads
 * and switches to new pages. The iPhone app is updated through the App Store only. Android keeps live updates.
 */
describe('the iPhone project', () => {
  it('leaves out the live-update plugin', () => {
    const included = config.ios?.includePlugins ?? [];
    expect(included).not.toContain('@capgo/capacitor-updater');
  });

  it('keeps every other plugin, purchases included', () => {
    const included = config.ios?.includePlugins ?? [];
    expect(included).toEqual(expect.arrayContaining(['@capgo/native-purchases', '@capacitor/app', '@capacitor/local-notifications']));
  });

  it('is not linked to the plugin in the committed package list', () => {
    expect(readFileSync('ios/App/CapApp-SPM/Package.swift', 'utf8')).not.toMatch(/capacitor-updater|CapgoCapacitorUpdater/);
  });

  it('does not limit the Android project', () => {
    expect(config.android?.includePlugins).toBeUndefined();
    expect(config.includePlugins).toBeUndefined();
  });
});
