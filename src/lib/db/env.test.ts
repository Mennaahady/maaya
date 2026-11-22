import { describe, expect, it } from 'vitest';
import { getDatabaseUrl } from './env';

describe('database environment', () => {
  it('requires a server-side database URL without leaking values', () => {
    expect(() => getDatabaseUrl({})).toThrow('DATABASE_URL must be configured on the server');
  });

  it('returns a configured server-side database URL', () => {
    expect(getDatabaseUrl({ DATABASE_URL: 'postgresql://localhost/egypt_explained' })).toBe('postgresql://localhost/egypt_explained');
  });
});
