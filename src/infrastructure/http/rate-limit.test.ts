// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { bucketName, createSharedLimiter, parseLimit, rateLimitSecret, rateLimiterFromEnv } from './rate-limit';

const open = () => true;
const rpcReturning = (results: Array<{ data?: unknown; error?: unknown } | Error>) => {
  const rpc = vi.fn(async () => {
    const next = results.shift() ?? { data: true };
    if (next instanceof Error) throw next;
    return { data: next.data ?? null, error: next.error ?? null };
  });
  return rpc;
};
const limiter = (rpc: ReturnType<typeof rpcReturning> | null, over: Partial<Parameters<typeof createSharedLimiter>[0]> = {}) =>
  createSharedLimiter({ scope: 'agent', perMinute: 10, dailyCap: 2000, secret: 'server-secret', client: rpc ? ({ rpc } as never) : null, memory: open, ...over });

describe('bucketName', () => {
  it('is the same for the same caller, different for another caller or scope, and does not contain the address', () => {
    const a = bucketName('s', 'agent', '203.0.113.7');
    expect(bucketName('s', 'agent', '203.0.113.7')).toBe(a);
    expect(bucketName('s', 'agent', '203.0.113.8')).not.toBe(a);
    expect(bucketName('s', 'another-route', '203.0.113.7')).not.toBe(a);
    expect(bucketName('other-secret', 'agent', '203.0.113.7')).not.toBe(a);
    expect(a).not.toContain('203');
    expect(a).toMatch(/^[0-9a-f]{48}$/);
  });
});

describe('the shared limiter', () => {
  it('stops at this server’s own limit without asking the database', async () => {
    const rpc = rpcReturning([]);
    expect(await limiter(rpc, { memory: () => false })('1.2.3.4')).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('asks the database for the caller’s allowance and for the daily cap, with the right numbers and a bucket that hides the address', async () => {
    const rpc = rpcReturning([{ data: true }, { data: true }]);
    expect(await limiter(rpc)('1.2.3.4')).toBe(true);
    expect(rpc).toHaveBeenNthCalledWith(1, 'hit_rate_limit', { p_bucket: bucketName('server-secret', 'agent', '1.2.3.4'), p_limit: 10, p_window_seconds: 60 });
    expect(rpc).toHaveBeenNthCalledWith(2, 'hit_rate_limit', { p_bucket: bucketName('server-secret', 'agent', 'daily-cap'), p_limit: 2000, p_window_seconds: 86_400 });
    expect(JSON.stringify(rpc.mock.calls)).not.toContain('1.2.3.4');
  });

  it('refuses a caller over their shared allowance, and does not spend the daily cap on them', async () => {
    const rpc = rpcReturning([{ data: false }]);
    expect(await limiter(rpc)('1.2.3.4')).toBe(false);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('refuses everyone once the daily cap is reached', async () => {
    expect(await limiter(rpcReturning([{ data: true }, { data: false }]))('1.2.3.4')).toBe(false);
  });

  it('lets requests through when the database cannot be reached, relying on the in-memory limit', async () => {
    expect(await limiter(rpcReturning([{ error: { code: 'x' } }]))('1.2.3.4')).toBe(true);
    expect(await limiter(rpcReturning([{ data: true }, { error: { code: 'x' } }]))('1.2.3.4')).toBe(true);
    expect(await limiter(rpcReturning([new Error('network')]))('1.2.3.4')).toBe(true);
  });

  it('uses only the in-memory limit with no database or no secret', async () => {
    const rpc = rpcReturning([]);
    expect(await limiter(null)('1.2.3.4')).toBe(true);
    expect(await limiter(rpc, { secret: undefined })('1.2.3.4')).toBe(true);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('really limits per server when it is the only limit', async () => {
    const solo = createSharedLimiter({ scope: 'agent', perMinute: 2, dailyCap: 2000, secret: undefined, client: null });
    expect([await solo('x'), await solo('x'), await solo('x'), await solo('y')]).toEqual([true, true, false, true]);
  });
});

describe('settings', () => {
  it('reads a daily limit as a sensible whole number, or uses the default', () => {
    expect(parseLimit('500', 2000)).toBe(500);
    for (const bad of [undefined, '', 'many', '0', '-5', '2.5', '1000000']) expect(parseLimit(bad, 2000)).toBe(2000);
  });

  it('keys bucket names with RATE_LIMIT_SECRET, or a hash of the Anthropic key, or nothing', () => {
    expect(rateLimitSecret({ RATE_LIMIT_SECRET: ' abc ' })).toBe('abc');
    const derived = rateLimitSecret({ ANTHROPIC_API_KEY: 'sk-ant-secret' });
    expect(derived).toMatch(/^[0-9a-f]{64}$/);
    expect(derived).not.toContain('sk-ant-secret');
    expect(rateLimitSecret({})).toBeUndefined();
  });

  it('builds a working limiter from settings with no Supabase: memory only', async () => {
    const allow = rateLimiterFromEnv('agent', 1, 10, 'AI_DAILY_LIMIT', {});
    expect(await allow('a')).toBe(true);
    expect(await allow('a')).toBe(false);
  });
});

describe('a limit with no daily cap', () => {
  it('counts each caller only, so one caller cannot use up everyone else’s day', async () => {
    const rpc = vi.fn(async () => ({ data: true, error: null }));
    const allow = createSharedLimiter({ scope: 'steps', perMinute: 60, dailyCap: null, secret: 's', client: { rpc } as never });
    expect(await allow('1.2.3.4')).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
