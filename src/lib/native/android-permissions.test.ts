// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const manifest = readFileSync(join(process.cwd(), 'android/app/src/main/AndroidManifest.xml'), 'utf8');

/** Google Play restricts exact alarms. A reminder two days ahead does not need one. */
describe('Android permissions', () => {
  it('takes out the exact alarm permission the reminder plugin adds', () => {
    expect(manifest).toMatch(/<uses-permission android:name="android\.permission\.SCHEDULE_EXACT_ALARM" tools:node="remove"\s*\/>/);
    expect(manifest).toContain('xmlns:tools="http://schemas.android.com/tools"');
  });

  it('asks for approximate location only', () => {
    expect(manifest).not.toContain('ACCESS_FINE_LOCATION');
  });
});
