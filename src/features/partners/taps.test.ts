// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { handlePartnerTap, type TapDeps } from './taps';

const listed = new Set(['ankhora']);

function deps(over: Partial<TapDeps> = {}): TapDeps & { count: ReturnType<typeof vi.fn> } {
  return { allow: () => true, listed, count: vi.fn(async () => {}), ...over } as TapDeps & { count: ReturnType<typeof vi.fn> };
}

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request('https://maayaapp.com/api/partner-tap', { method: 'POST', body, headers: { 'content-type': 'text/plain;charset=UTF-8', ...headers } });
const tap = (over: Record<string, unknown> = {}) => JSON.stringify({ partner: 'ankhora', button: 'call', place: 'partners', ...over });

describe('handlePartnerTap', () => {
  it('counts a listed partner tap sent as text/plain', async () => {
    const d = deps();
    const response = await handlePartnerTap(post(tap()), d);
    expect(response.status).toBe(204);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(d.count).toHaveBeenCalledTimes(1);
    expect(d.count).toHaveBeenCalledWith({ partner: 'ankhora', button: 'call', place: 'partners' });
  });

  it('counts nothing for an unlisted partner', async () => {
    const d = deps();
    expect((await handlePartnerTap(post(tap({ partner: 'egytranscript' })), d)).status).toBe(204);
    expect(d.count).not.toHaveBeenCalled();
  });

  it('counts nothing for a bad button or place', async () => {
    const d = deps();
    expect((await handlePartnerTap(post(tap({ button: 'sms' })), d)).status).toBe(204);
    expect((await handlePartnerTap(post(tap({ place: 'home' })), d)).status).toBe(204);
    expect(d.count).not.toHaveBeenCalled();
  });

  it('counts nothing for an empty, non-JSON or over-1KB body', async () => {
    const d = deps();
    for (const body of ['', 'not json', 'null', tap({ padding: 'x'.repeat(1100) })]) expect((await handlePartnerTap(post(body), d)).status).toBe(204);
    expect(d.count).not.toHaveBeenCalled();
  });

  it('counts nothing when rate-limited', async () => {
    const d = deps({ allow: () => false });
    expect((await handlePartnerTap(post(tap()), d)).status).toBe(204);
    expect(d.count).not.toHaveBeenCalled();
  });

  it('still answers 204 when counting throws', async () => {
    const d = deps({ count: vi.fn(async () => { throw new Error('database down'); }) });
    expect((await handlePartnerTap(post(tap()), d)).status).toBe(204);
  });

  it('junk and unlisted taps do not spend the rate limit', async () => {
    const allow = vi.fn(() => true);
    for (const body of ['', 'not json', tap({ partner: 'egytranscript' }), tap({ button: 'sms' })]) await handlePartnerTap(post(body), deps({ allow }));
    expect(allow).not.toHaveBeenCalled();
  });

  it('limits by the first x-forwarded-for address', async () => {
    const allow = vi.fn(() => true);
    await handlePartnerTap(post(tap(), { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }), deps({ allow }));
    expect(allow).toHaveBeenCalledWith('1.2.3.4');
  });
});
