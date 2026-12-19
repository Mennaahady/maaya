import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Partner } from '@/features/partners/partners';
import { sendTap } from '@/features/partners/send-tap';
import { PartnerCard } from './partner-card';

vi.mock('@/features/partners/send-tap', () => ({ sendTap: vi.fn() }));

// A made-up business: no real one is built into the app any more.
const shop: Partner = { id: 'tours-co', name: 'Tours Co', offer: { en: 'Private tours.', ar: 'جولات خاصة.' }, phone: '+20 10 12345678', website: 'https://example.com/', logo: { src: '/partners/tours-co.svg', width: 348, height: 94 } };
const logoLink = () => screen.getByRole('img', { name: 'Tours Co' }).closest('a')!;
const callLink = () => screen.getByRole('link', { name: /Call/ });

afterEach(() => { vi.mocked(sendTap).mockClear(); });

describe('PartnerCard taps', () => {
  it('a click on Call sends a call tap for this place', () => {
    render(<PartnerCard partner={shop} language="en" place="partners" />);
    fireEvent.click(callLink());
    expect(sendTap).toHaveBeenCalledWith({ partner: 'tours-co', button: 'call', place: 'partners' });
  });

  it('a click on the logo sends a website tap', () => {
    render(<PartnerCard partner={shop} language="en" place="answer" />);
    fireEvent.click(logoLink());
    expect(sendTap).toHaveBeenCalledWith({ partner: 'tours-co', button: 'website', place: 'answer' });
  });

  it('a middle-click on the logo also counts', () => {
    render(<PartnerCard partner={shop} language="en" place="partners" />);
    fireEvent(logoLink(), new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }));
    fireEvent(logoLink(), new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 2 }));
    expect(sendTap).toHaveBeenCalledTimes(1);
    expect(sendTap).toHaveBeenCalledWith({ partner: 'tours-co', button: 'website', place: 'partners' });
  });

  it('the links keep their href and are not blocked', () => {
    render(<PartnerCard partner={shop} language="en" place="partners" />);
    expect(callLink().getAttribute('href')).toBe('tel:+201012345678');
    expect(logoLink().getAttribute('href')).toBe('https://example.com/');
    expect(fireEvent.click(callLink())).toBe(true);
    expect(fireEvent.click(logoLink())).toBe(true);
  });
});

describe('sendTap', async () => {
  const { sendTap: realSendTap } = await vi.importActual<typeof import('@/features/partners/send-tap')>('@/features/partners/send-tap');
  const tap = { partner: 'tours-co', button: 'call', place: 'partners' } as const;

  it('sendTap uses a text/plain beacon', () => {
    const sendBeacon = vi.fn<Navigator['sendBeacon']>(() => true);
    const fetcher = vi.fn();
    realSendTap(tap, { sendBeacon }, fetcher as unknown as typeof fetch);
    const [url, body] = sendBeacon.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/partner-tap$/);
    expect((body as Blob).type).toBe('text/plain');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('sendTap falls back to keepalive fetch when the beacon is refused', () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    realSendTap(tap, { sendBeacon: () => false }, fetcher as unknown as typeof fetch);
    expect(fetcher).toHaveBeenCalledWith(expect.stringMatching(/\/api\/partner-tap$/), expect.objectContaining({ method: 'POST', keepalive: true, body: JSON.stringify(tap) }));
  });

  it('sendTap never throws', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('offline'));
    expect(() => realSendTap(tap, { sendBeacon: () => { throw new Error('blocked'); } }, fetcher as unknown as typeof fetch)).not.toThrow();
    expect(() => realSendTap(tap, undefined, (() => { throw new Error('no fetch'); }) as unknown as typeof fetch)).not.toThrow();
    await Promise.resolve();
  });
});
