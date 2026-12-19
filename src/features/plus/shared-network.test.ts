import { describe, expect, it, vi } from 'vitest';
import { freeFullAnswerFromEnv } from './access';

/** Counts as the database function does: a refused hit is not recorded. */
const counts = new Map<string, number>();
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    rpc: async (_name: string, { p_bucket, p_limit }: { p_bucket: string; p_limit: number }) => {
      const used = counts.get(p_bucket) ?? 0;
      if (used >= p_limit) return { data: false, error: null };
      counts.set(p_bucket, used + 1);
      return { data: true, error: null };
    },
  }),
}));

describe('the shared count in the database', () => {
  it('lets the next phone on the same network have its free answer after one phone kept asking', async () => {
    const freeToday = freeFullAnswerFromEnv({ NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-long-enough-to-pass', RATE_LIMIT_SECRET: 'secret' });
    const from = (device: string) => new Request('https://maayaapp.com/api/agent', { method: 'POST', headers: { 'x-forwarded-for': '8.8.4.4', 'x-maaya-device': device } });
    expect(await freeToday(from('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'))).toBe(true);
    for (let again = 0; again < 25; again++) expect(await freeToday(from('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'))).toBe(false);
    expect(await freeToday(from('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'))).toBe(true);
  });
});
