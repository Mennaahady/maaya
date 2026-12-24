// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// The tile build is a Python script. Its privacy rule (a nanny or housekeeper agency needs a domestic word AND an agency
// word in its name) and its search-spam rule run on text, so the script checks them on sample names with --self-test.
const hasPython = spawnSync('python', ['-c', 'import duckdb']).status === 0;

describe('scripts/build-places.py name rules', () => {
  it.skipIf(!hasPython)('keeps an agency, drops a person, and drops a phone number written into a name', () => {
    const run = spawnSync('python', ['scripts/build-places.py', '--self-test'], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    expect(run.stderr).toBe('');
    expect(run.stdout).toMatch(/self-test passed/);
    expect(run.status).toBe(0);
  });
});
