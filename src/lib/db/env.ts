export function getDatabaseUrl(env: { DATABASE_URL?: string }): string {
  const databaseUrl = env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be configured on the server');
  }
  return databaseUrl;
}
