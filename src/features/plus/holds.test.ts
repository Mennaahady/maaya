// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { modelAccessFromEnv, settleFromEnv, spendCreditFromEnv } from './access';

const rpc = vi.fn();
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc }) }));

const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key-not-real-00000000000000000000', SUPABASE_SERVICE_ROLE_KEY: 'test-service-key-not-real', AI_FREE_PER_DAY: '3' };
const ID = '11111111-1111-4111-8111-111111111111';
const signedIn = new Request('https://maaya.example/api/agent', { headers: { Authorization: 'Bearer tok' } });
const held = (access: string, hold: string | null) => ({ data: [{ access, hold }], error: null, status: 200 });

beforeEach(() => rpc.mockReset());

describe('holding a question until it is answered', () => {
  it('keeps the hold so the server can say how it ended', async () => {
    rpc.mockResolvedValueOnce(held('credit', 'h1'));
    const charge = { requestId: ID };
    expect(await modelAccessFromEnv(env)(signedIn, charge)).toBe('credit');
    expect(rpc).toHaveBeenCalledWith('hold_ai_question', { p_free: 3, p_request: ID });
    expect(charge).toEqual({ requestId: ID, hold: 'h1' });
  });

  it('charges nothing for an answer asked for again, and says when one is still running', async () => {
    rpc.mockResolvedValueOnce(held('replay', null)).mockResolvedValueOnce(held('running', null));
    expect(await modelAccessFromEnv(env)(signedIn, { requestId: ID })).toBe('free');
    expect(await modelAccessFromEnv(env)(signedIn, { requestId: ID })).toBe('running');
  });

  it('works as before when the database does not have holds yet', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'PGRST202' }, status: 404 }).mockResolvedValueOnce({ data: 'free', error: null, status: 200 });
    expect(await modelAccessFromEnv(env)(signedIn, { requestId: ID })).toBe('free');
    expect(rpc).toHaveBeenLastCalledWith('use_ai_question', { p_free: 3 });
  });

  it('holds nothing when the server could not release it again', async () => {
    rpc.mockResolvedValueOnce({ data: 'credit', error: null, status: 200 });
    await modelAccessFromEnv({ ...env, SUPABASE_SERVICE_ROLE_KEY: '' })(signedIn, { requestId: ID });
    expect(rpc).toHaveBeenCalledWith('use_ai_question', { p_free: 3 });
    expect(settleFromEnv({ ...env, SUPABASE_SERVICE_ROLE_KEY: '' })).toBeUndefined();
  });

  it('holds a story credit on the locked website', async () => {
    rpc.mockResolvedValueOnce(held('credit', 'h2'));
    const charge = { requestId: ID };
    expect(await spendCreditFromEnv(env)('tok', charge)).toBe(true);
    expect(rpc).toHaveBeenCalledWith('hold_ai_question', { p_free: 0, p_request: ID });
    expect(charge).toMatchObject({ hold: 'h2' });
  });

  it('settles with the server key', async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null });
    await settleFromEnv(env)!('h1', false);
    expect(rpc).toHaveBeenCalledWith('settle_ai_question', { p_hold: 'h1', p_delivered: false });
  });
});
