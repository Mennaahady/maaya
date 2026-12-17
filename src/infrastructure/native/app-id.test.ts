// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import config from '../../../capacitor.config';

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const matches = (file: string, pattern: RegExp) => [...read(file).matchAll(pattern)].map(match => match[1]);

/** The app id is permanent once published, and it is written in several native files. They must never drift apart. */
describe('the app id', () => {
  const id = config.appId as string;

  it('comes from the domain and is no longer the placeholder', () => {
    expect(id).toBe('com.maayaapp.app');
  });

  it('is the same on Android: build file, resources, folder and package line', () => {
    expect(matches('android/app/build.gradle', /(?:namespace\s*=\s*|applicationId\s+)"([^"]+)"/g)).toEqual([id, id]);
    expect(matches('android/app/src/main/res/values/strings.xml', /name="(?:package_name|custom_url_scheme)">([^<]+)</g)).toEqual([id, id]);
    const activity = `android/app/src/main/java/${id.split('.').join('/')}/MainActivity.java`;
    expect(existsSync(join(process.cwd(), activity))).toBe(true);
    expect(read(activity)).toContain(`package ${id};`);
  });

  it('is the same on iPhone: the project and the sign-in address name', () => {
    const bundles = matches('ios/App/App.xcodeproj/project.pbxproj', /PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g);
    expect(bundles.length).toBeGreaterThan(0);
    for (const bundle of bundles) expect(bundle).toBe(id);
    expect(read('ios/App/App/Info.plist')).toContain(`<string>${id}.auth</string>`);
  });
});
