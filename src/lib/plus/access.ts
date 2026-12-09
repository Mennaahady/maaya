import { createClient } from '@supabase/supabase-js';
import { createLimiter } from '@/lib/agent/handler';
import { parseBackendConfig } from '@/lib/backend/config';
import { bucketName, rateLimitSecret } from '@/lib/http/rate-limit';

type Env = Record<string, string | undefined>;

/**
 * plus: no limit. free: one of today's free AI questions was used. credit: today's free ones are used up,
 * so one question banked from a published story was spent. limit: nothing is left.
 */
export type ModelAccess = 'plus' | 'free' | 'credit' | 'limit';

/** What the database said, as an access. Anything unexpected lets the question through, as other trouble does. */
export function accessFromAnswer(data: unknown): ModelAccess {
  return data === 'plus' || data === 'free' || data === 'credit' || data === 'limit' ? data : 'free';
}

export type AccessDeps = {
  /** Asks about the signed-in person. Null means the sign-in token was not valid, so the caller counts as signed out. */
  account(token: string): Promise<ModelAccess | null>;
  /** One of today's free questions for a signed-out caller. False when used up. */
  anonymous(caller: string): Promise<boolean>;
};

/** Decides whether this request may use the AI model. Plus is checked first, then the free question for the day. */
export function createModelAccess(deps: AccessDeps): (request: Request) => Promise<ModelAccess> {
  return async request => {
    const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
    if (token) {
      const known = await deps.account(token);
      if (known) return known;
    }
    const caller = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    return (await deps.anonymous(caller)) ? 'free' : 'limit';
  };
}

/** AI_FREE_PER_DAY: how many AI questions each person gets free a day. 1 unless set. "unlimited" switches the limit off. */
export function freePerDay(env: Env = process.env): number | 'unlimited' {
  const value = env.AI_FREE_PER_DAY?.trim().toLowerCase();
  if (value === 'unlimited') return 'unlimited';
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 1000 ? parsed : 1;
}

/** The limit built from the settings. Without accounts there is nothing to count against, so the AI stays as open as it was. */
export function modelAccessFromEnv(env: Env = process.env): (request: Request) => Promise<ModelAccess> {
  const free = freePerDay(env);
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (free === 'unlimited' || !config) return async () => 'free';

  const secret = rateLimitSecret(env);
  const memory = createLimiter(Math.max(free, 1), 86_400_000);
  const anon = createClient(config.url, config.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

  return createModelAccess({
    async account(token) {
      const client = createClient(config.url, config.anonKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
      try {
        const { data, error, status } = await client.rpc('use_ai_question', { p_free: free });
        // A token that is not valid, or expired: the caller is treated as signed out.
        if (error && (status === 401 || error.code === '28000' || String(error.code).startsWith('PGRST30'))) return null;
        // Any other trouble reaching the database lets the question through, as the other limits do.
        if (error) return 'free';
        return accessFromAnswer(data);
      } catch { return 'free'; }
    },
    async anonymous(caller) {
      if (free === 0) return false;
      if (!secret) return memory(caller);
      try {
        const { data, error } = await anon.rpc('hit_rate_limit', { p_bucket: bucketName(secret, 'ai-free', caller), p_limit: free, p_window_seconds: 86_400 });
        return error ? true : data !== false;
      } catch { return true; }
    },
  });
}
