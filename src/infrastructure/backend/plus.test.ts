import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { createSupabasePlus } from './plus';

const clientWith = (rpc: ReturnType<typeof vi.fn>) => ({ rpc } as unknown as SupabaseClient);

describe('aiCredits', () => {
  it('asks the database about the signed-in person and returns the number', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: 7, error: null });
    expect(await createSupabasePlus(clientWith(rpc)).aiCredits()).toEqual({ ok: true, value: 7 });
    expect(rpc).toHaveBeenCalledWith('my_ai_credits');
  });

  it('says it failed on an error, a throw, or an answer that is not a whole number of 0 or more', async () => {
    for (const result of [{ data: null, error: new Error('x') }, { data: 'seven', error: null }, { data: null, error: null }, { data: -1, error: null }, { data: 2.5, error: null }]) {
      expect(await createSupabasePlus(clientWith(vi.fn().mockResolvedValue(result))).aiCredits()).toEqual({ ok: false, reason: 'failed' });
    }
    expect(await createSupabasePlus(clientWith(vi.fn().mockRejectedValue(new Error('offline')))).aiCredits()).toEqual({ ok: false, reason: 'failed' });
  });
});
