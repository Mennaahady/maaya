import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migration = readFileSync(resolve(process.cwd(), 'db/migrations/0001_initial.sql'), 'utf8');

describe('initial database migration', () => {
  it('creates a versioned migration ledger with a primary key', () => {
    expect(migration).toMatch(/create table if not exists schema_migrations/i);
    expect(migration).toMatch(/version\s+integer\s+primary key/i);
    expect(migration).toMatch(/name\s+text\s+not null/i);
  });

  it('does not create fields for national IDs, passports, or document blobs', () => {
    expect(migration).not.toMatch(/national[_\s]?id|passport|document[_\s]?blob/i);
  });
});

