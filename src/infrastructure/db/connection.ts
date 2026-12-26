import 'server-only';
import { Pool } from 'pg';
import { getDatabaseUrl } from './env';

const globalForDatabase = globalThis as typeof globalThis & { databasePool?: Pool };

export function getDatabasePool(): Pool {
  if (!globalForDatabase.databasePool) {
    globalForDatabase.databasePool = new Pool({
      connectionString: getDatabaseUrl({ DATABASE_URL: process.env.DATABASE_URL }),
      max: 5,
      idleTimeoutMillis: 30_000,
    });
  }

  return globalForDatabase.databasePool;
}
