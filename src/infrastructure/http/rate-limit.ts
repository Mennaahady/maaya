import { createHash, createHmac } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createLimiter } from '@/ai/handler';
import { parseBackendConfig } from '@/infrastructure/backend/config';

export type Allow = (key: string) => boolean | Promise<boolean>;
type Rpc = Pick<SupabaseClient, 'rpc'>;

/**
 * A bucket name only this server can produce. The database function behind the shared limit is callable by
 * anyone who holds the public key, so the name is a keyed hash: nobody else can guess it, use up someone's
 * allowance or empty the daily cap. It also keeps the caller's address out of the database.
 */
export function bucketName(secret: string, scope: string, key: string): string {
  return createHmac('sha256', secret).update(`${scope}:${key}`).digest('hex').slice(0, 48);
}

export type SharedLimiterOptions = {
  scope: string;
  perMinute: number;
  /** Total calls per day across every caller and every server: a cap on what a feature can cost. Null for a route that costs nothing per call. */
  dailyCap: number | null;
  secret: string | undefined;
  client: Rpc | null;
  /** The in-memory limit checked first. Defaults to the same per-minute rate. */
  memory?: Allow;
};

/**
 * Three checks, cheapest first: this server's own memory, then the caller's allowance shared across all
 * servers, then the daily cap. If the database cannot be reached the in-memory limit still applies and the
 * request goes through, so a database outage does not take the feature down.
 */
export function createSharedLimiter(options: SharedLimiterOptions): Allow {
  const memory = options.memory ?? createLimiter(options.perMinute, 60_000);
  return async key => {
    if (!(await memory(key))) return false;
    if (!options.client || !options.secret) return true;
    try {
      const caller = await options.client.rpc('hit_rate_limit', { p_bucket: bucketName(options.secret, options.scope, key), p_limit: options.perMinute, p_window_seconds: 60 });
      if (caller.error) return true;
      if (caller.data === false) return false;
      if (options.dailyCap === null) return true;
      const day = await options.client.rpc('hit_rate_limit', { p_bucket: bucketName(options.secret, options.scope, 'daily-cap'), p_limit: options.dailyCap, p_window_seconds: 86_400 });
      if (day.error) return true;
      return day.data !== false;
    } catch {
      return true;
    }
  };
}

/** A whole number from a setting, or the default when it is missing or silly. */
export function parseLimit(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 100_000 ? parsed : fallback;
}

/** The secret for bucket names: RATE_LIMIT_SECRET, or a hash of the Anthropic key when that is all there is. Undefined means memory-only. */
export function rateLimitSecret(env: Record<string, string | undefined> = process.env): string | undefined {
  if (env.RATE_LIMIT_SECRET?.trim()) return env.RATE_LIMIT_SECRET.trim();
  if (env.ANTHROPIC_API_KEY?.trim()) return createHash('sha256').update(`rate-limit:${env.ANTHROPIC_API_KEY.trim()}`).digest('hex');
  return undefined;
}

/** The limiter for a route, built from the settings. With no Supabase or no secret it is the per-server limit only. */
export function rateLimiterFromEnv(scope: string, perMinute: number, defaultDailyCap: number | null, dailyCapSetting: string, env: Record<string, string | undefined> = process.env): Allow {
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const client = config ? createClient(config.url, config.anonKey, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return createSharedLimiter({ scope, perMinute, dailyCap: defaultDailyCap === null ? null : parseLimit(env[dailyCapSetting], defaultDailyCap), secret: rateLimitSecret(env), client });
}
