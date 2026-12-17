import { createClient } from '@supabase/supabase-js';
import { createLimiter } from '@/ai/handler';
import { parseBackendConfig } from '@/infrastructure/backend/config';
import { bucketName, rateLimitSecret } from '@/infrastructure/http/rate-limit';

type Env = Record<string, string | undefined>;

/**
 * plus: no limit. free: one of today's free AI questions was used. credit: today's free ones are used up,
 * so one question banked from a published story was spent. limit: nothing is left.
 */
export type ModelAccess = 'plus' | 'free' | 'credit' | 'limit' | 'running';

/** One request's payment: the app's id for it, and the hold the database gave, to be settled when it ends. */
export type Charge = { requestId: string; hold?: string };

const serviceKey = (env: Env) => env.SUPABASE_SERVICE_ROLE_KEY?.trim();

/**
 * Takes a free question or a credit, to be given back if no answer is delivered. Null when the database has no
 * holds yet, so the older way is used and nothing depends on which is deployed first. 'none' is an expired sign-in.
 */
async function hold(client: { rpc(fn: string, args?: Record<string, unknown>): PromiseLike<unknown> }, free: number, charge: Charge): Promise<ModelAccess | 'none' | null> {
  const { data, error, status } = await client.rpc('hold_ai_question', { p_free: free, p_request: charge.requestId }) as { data: unknown; error: { code?: string } | null; status: number };
  if (error?.code === 'PGRST202') return null;
  if (error && (status === 401 || error.code === '28000' || String(error.code).startsWith('PGRST30'))) return 'none';
  if (error) return 'free';
  const row = (Array.isArray(data) ? data[0] : data) as { access?: unknown; hold?: unknown } | null;
  if (typeof row?.hold === 'string') charge.hold = row.hold;
  if (row?.access === 'running') return 'running';
  return row?.access === 'replay' ? 'free' : accessFromAnswer(row?.access);
}

/** What the database said, as an access. Anything unexpected lets the question through, as other trouble does. */
export function accessFromAnswer(data: unknown): ModelAccess {
  return data === 'plus' || data === 'free' || data === 'credit' || data === 'limit' ? data : 'free';
}

export type AccessDeps = {
  /** Asks about the signed-in person. Null means the sign-in token was not valid, so the caller counts as signed out. */
  account(token: string, charge?: Charge): Promise<ModelAccess | null>;
  /**
   * One of today's free questions for a signed-out caller. False when used up. The device code, when the app
   * sends one, is what is counted: many people in Egypt share one internet address (mobile networks, offices),
   * so counting by address alone would use up their questions for one another.
   */
  anonymous(caller: { ip: string; device: string | null }): Promise<boolean>;
};

/** The random code the app keeps on the device. Anything else is ignored, and the address is counted instead. */
export function deviceCode(request: Request): string | null {
  const code = request.headers.get('x-maaya-device')?.trim() ?? '';
  return /^[A-Za-z0-9-]{16,64}$/.test(code) ? code : null;
}

/** How many free questions one internet address may use a day, counting every device behind it, for each one a person gets. */
export const DEVICES_PER_ADDRESS = 20;

/** Decides whether this request may use the AI model. Plus is checked first, then the free question for the day. */
export function createModelAccess(deps: AccessDeps): (request: Request, charge?: Charge) => Promise<ModelAccess> {
  return async (request, charge) => {
    const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
    if (token) {
      const known = await deps.account(token, charge);
      if (known) return known;
    }
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    return (await deps.anonymous({ ip, device: deviceCode(request) })) ? 'free' : 'limit';
  };
}

export type PlusState = 'active' | 'none' | 'signed-out' | 'unknown';

/** What `plus_until` said. Trouble is told apart from "no Plus", so a member is never asked to buy it again. */
export function plusStateFromAnswer({ data, error, status }: { data: unknown; error: { code?: string } | null; status: number }): PlusState {
  if (error) return status === 401 || error.code === '28000' || String(error.code).startsWith('PGRST30') ? 'signed-out' : 'unknown';
  return typeof data === 'string' ? 'active' : 'none';
}

/** Whether the person behind a sign-in token has Plus now. It uses up no free question. */
export function plusCheckFromEnv(env: Env = process.env): (token: string) => Promise<PlusState> {
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!config) return async () => 'unknown';
  return async token => {
    const client = createClient(config.url, config.anonKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
    try { return plusStateFromAnswer(await client.rpc('plus_until')); } catch { return 'unknown'; }
  };
}

/** Spends one story credit of the person behind a token. False when they have none, or the database is in trouble. */
export function spendCreditFromEnv(env: Env = process.env): (token: string, charge?: Charge) => Promise<boolean | 'running'> {
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!config) return async () => false;
  return async (token, charge) => {
    const client = createClient(config.url, config.anonKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
    try {
      const held = charge && serviceKey(env) ? await hold(client, 0, charge) : null;
      if (held === 'running') return 'running';
      if (held !== null) return held === 'credit' || held === 'plus' || (held === 'free' && !charge?.hold);
      const { data, error } = await client.rpc('spend_ai_credit');
      return !error && data === true;
    } catch { return false; }
  };
}

/** Says how a held question ended. Only the server's key may. Absent without it, and then nothing is held. */
export function settleFromEnv(env: Env = process.env): ((hold: string, delivered: boolean) => Promise<void>) | undefined {
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const key = serviceKey(env);
  if (!config || !key) return undefined;
  const client = createClient(config.url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return async (id, delivered) => {
    const { error } = await client.rpc('settle_ai_question', { p_hold: id, p_delivered: delivered });
    // A hold left open is given back by the database after five minutes.
    if (error) console.error('[agent] could not settle a held question');
  };
}

/** AI_FREE_PER_DAY: how many AI questions each person gets free a day. 1 unless set. "unlimited" switches the limit off. */
export function freePerDay(env: Env = process.env): number | 'unlimited' {
  const value = env.AI_FREE_PER_DAY?.trim().toLowerCase();
  if (value === 'unlimited') return 'unlimited';
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 1000 ? parsed : 1;
}

/**
 * AI_FREE_SIGNED_OUT_PER_DAY: how many AI questions a day someone gets before making an account. 1 unless set, and
 * never more than an account gets. The next question asks them to make a free account, which gets AI_FREE_PER_DAY.
 */
export function signedOutPerDay(env: Env = process.env): number | 'unlimited' {
  const free = freePerDay(env);
  if (free === 'unlimited') return 'unlimited';
  const parsed = Number(env.AI_FREE_SIGNED_OUT_PER_DAY?.trim());
  const out = env.AI_FREE_SIGNED_OUT_PER_DAY?.trim() && Number.isInteger(parsed) && parsed >= 0 ? parsed : 1;
  return Math.min(out, free);
}

/** How many full answers a day someone without Plus gets on the locked website. */
export const FREE_FULL_PER_DAY = 1;

/**
 * Today's free full answer on the locked website, counted by the random code on the device, signed in or not, so
 * making an account does not give a second one. The address has a much larger cap, as for free questions. In
 * database trouble it says no: the lock does not open by itself.
 */
export function freeFullAnswerFromEnv(env: Env = process.env): (request: Request) => Promise<boolean> {
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const secret = rateLimitSecret(env);
  const memory = createLimiter(FREE_FULL_PER_DAY, 86_400_000);
  const memoryAddress = createLimiter(FREE_FULL_PER_DAY * DEVICES_PER_ADDRESS, 86_400_000);
  const client = config && secret ? createClient(config.url, config.anonKey, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return async request => {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const device = deviceCode(request);
    // The device is asked first: a refused device must not use up the address, which many people share on mobile networks.
    if (!client) return device ? memory(`device:${device}`) && memoryAddress(ip) : memory(ip);
    const hit = async (scope: string, key: string, limit: number) => {
      try {
        const { data, error } = await client.rpc('hit_rate_limit', { p_bucket: bucketName(secret!, scope, key), p_limit: limit, p_window_seconds: 86_400 });
        return !error && data !== false;
      } catch { return false; }
    };
    if (!device) return hit('web-full', ip, FREE_FULL_PER_DAY);
    return (await hit('web-full-device', device, FREE_FULL_PER_DAY)) && hit('web-full-address', ip, FREE_FULL_PER_DAY * DEVICES_PER_ADDRESS);
  };
}

/** The limit built from the settings. Without accounts there is nothing to count against, so the AI stays as open as it was. */
export function modelAccessFromEnv(env: Env = process.env): (request: Request, charge?: Charge) => Promise<ModelAccess> {
  const free = freePerDay(env);
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (free === 'unlimited' || !config) return async () => 'free';

  const out = signedOutPerDay(env) as number;
  const secret = rateLimitSecret(env);
  const memory = createLimiter(Math.max(out, 1), 86_400_000);
  const memoryAddress = createLimiter(Math.max(out, 1) * DEVICES_PER_ADDRESS, 86_400_000);
  const anon = createClient(config.url, config.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

  return createModelAccess({
    async account(token, charge) {
      const client = createClient(config.url, config.anonKey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
      try {
        const held = charge && serviceKey(env) ? await hold(client, free, charge) : null;
        if (held !== null) return held === 'none' ? null : held;
        const { data, error, status } = await client.rpc('use_ai_question', { p_free: free });
        // A token that is not valid, or expired: the caller is treated as signed out.
        if (error && (status === 401 || error.code === '28000' || String(error.code).startsWith('PGRST30'))) return null;
        // Any other trouble reaching the database lets the question through, as the other limits do.
        if (error) return 'free';
        return accessFromAnswer(data);
      } catch { return 'free'; }
    },
    async anonymous({ ip, device }) {
      if (out === 0) return false;
      // With a device code: that device's own questions, and a much larger cap for the whole address so that
      // clearing the app's storage does not give endless questions. Without one (an older app): the address only.
      // The device is asked first: a refused device must not use up the address, which many people share.
      if (!secret) return device ? memory(`device:${device}`) && memoryAddress(ip) : memory(ip);
      const hit = async (scope: string, key: string, limit: number) => {
        try {
          const { data, error } = await anon.rpc('hit_rate_limit', { p_bucket: bucketName(secret, scope, key), p_limit: limit, p_window_seconds: 86_400 });
          return error ? true : data !== false;
        } catch { return true; }
      };
      if (!device) return hit('ai-free', ip, out);
      return (await hit('ai-free-device', device, out)) && hit('ai-free-address', ip, out * DEVICES_PER_ADDRESS);
    },
  });
}
