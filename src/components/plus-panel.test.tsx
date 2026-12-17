import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend } from '@/test/fake-backend';
import { startCheckout } from '@/features/plus/client';
import { PlusPanel } from './plus-panel';

afterEach(() => vi.unstubAllGlobals());

describe('PlusPanel', () => {
  it('offers the two passes with their pound prices to someone without Plus', async () => {
    render(<PlusPanel language="en" backend={fakeBackend()} />);
    expect(await screen.findByRole('button', { name: /1 month · EGP\s?60/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /12 months · EGP\s?600/ })).toBeInTheDocument();
  });

  it.each(['en', 'ar'] as const)('shows only the pitch and the two passes, with no extra lines (%s)', async language => {
    const { container } = render(<PlusPanel language={language} backend={fakeBackend()} />);
    await screen.findAllByRole('button');
    expect(container.querySelectorAll('p')).toHaveLength(1);
  });

  it('turns a code into Plus', async () => {
    const plusUntil = vi.fn().mockResolvedValueOnce({ ok: true, value: null }).mockResolvedValue({ ok: true, value: '2027-12-20T10:00:00Z' });
    const redeemPromo = vi.fn().mockResolvedValue({ ok: true, value: 'ok' });
    render(<PlusPanel language="en" backend={fakeBackend({ plusUntil, redeemPromo })} />);
    await userEvent.click(await screen.findByRole('button', { name: 'I have a code' }));
    await userEvent.type(screen.getByLabelText('Your code'), 'tryit');
    await userEvent.click(screen.getByRole('button', { name: 'Use code' }));
    expect(redeemPromo).toHaveBeenCalledWith('tryit');
    expect(await screen.findByText(/Plus is on until 20 December 2027/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Your code')).not.toBeInTheDocument();
  });

  it.each([['used-up', 'All the places for this code are taken.'], ['already', 'You have already used this code.'], ['invalid', 'That code did not work. Check the letters.']])('says why a code did not work (%s)', async (value, words) => {
    render(<PlusPanel language="en" backend={fakeBackend({ redeemPromo: vi.fn().mockResolvedValue({ ok: true, value }) })} />);
    await userEvent.click(await screen.findByRole('button', { name: 'I have a code' }));
    await userEvent.type(screen.getByLabelText('Your code'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Use code' }));
    expect(await screen.findByText(words)).toBeInTheDocument();
  });

  it('says when Plus ends for someone who has it', async () => {
    render(<PlusPanel language="en" backend={fakeBackend({ plusUntil: vi.fn().mockResolvedValue({ ok: true, value: '2027-12-09T10:00:00Z' }) })} />);
    expect(await screen.findByRole('status')).toHaveTextContent(/Plus is on until 9 December 2027\. Nothing to pay\./);
  });

  it('asks a member for no money until they choose to add time', async () => {
    render(<PlusPanel language="en" backend={fakeBackend({ plusUntil: vi.fn().mockResolvedValue({ ok: true, value: '2027-12-09T10:00:00Z' }) })} />);
    const more = await screen.findByRole('button', { name: 'Add more time' });
    expect(screen.queryByRole('button', { name: /EGP/ })).not.toBeInTheDocument();
    await userEvent.click(more);
    expect(screen.getByRole('button', { name: /1 month · EGP\s?60/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /12 months · EGP\s?600/ })).toBeInTheDocument();
  });

  it('does not claim Plus when it could not be checked', async () => {
    render(<PlusPanel language="en" backend={fakeBackend({ plusUntil: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) })} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not check your plus/i);
  });

  it('starts a payment with the signed-in token and opens only what the server returns', async () => {
    const fetcher = vi.fn(async () => Response.json({ url: 'https://payments.kashier.io/session/s1' }));
    vi.stubGlobal('fetch', fetcher);
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    render(<PlusPanel language="en" backend={fakeBackend({ accessToken: vi.fn().mockResolvedValue('tok') })} />);
    await userEvent.click(await screen.findByRole('button', { name: /12 months/ }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://payments.kashier.io/session/s1'));
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/plus/checkout');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer tok' });
    expect(JSON.parse(String(init.body))).toEqual({ pass: 'year', language: 'en' });
  });

  it('tells the person when payment cannot start, and does not leave the page', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('x', { status: 503 })));
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    render(<PlusPanel language="en" backend={fakeBackend({ accessToken: vi.fn().mockResolvedValue('tok') })} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    expect(await screen.findByText(/cannot be bought right now/i)).toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();
  });

  it('asks to sign in again when there is no token', async () => {
    render(<PlusPanel language="en" backend={fakeBackend()} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    expect(await screen.findByText(/sign in again/i)).toBeInTheDocument();
  });

  it('shows Arabic copy', async () => {
    render(<PlusPanel language="ar" backend={fakeBackend()} />);
    expect(await screen.findByRole('heading', { name: 'معايا Plus' })).toBeInTheDocument();
  });
});

describe('startCheckout', () => {
  it('refuses a reply that points anywhere but https', async () => {
    expect(await startCheckout('t', 'month', 'en', (async () => Response.json({ url: 'http://x.example' })) as never)).toEqual({ ok: false, reason: 'unavailable' });
    expect(await startCheckout('t', 'month', 'en', (async () => Response.json({ url: 'javascript:alert(1)' })) as never)).toEqual({ ok: false, reason: 'unavailable' });
  });
  it('maps the server’s answers', async () => {
    expect(await startCheckout('t', 'month', 'en', (async () => new Response('', { status: 401 })) as never)).toEqual({ ok: false, reason: 'sign-in' });
    expect(await startCheckout('t', 'month', 'en', (async () => new Response('', { status: 429 })) as never)).toEqual({ ok: false, reason: 'busy' });
    expect(await startCheckout('t', 'month', 'en', (async () => { throw new Error('offline'); }) as never)).toEqual({ ok: false, reason: 'unavailable' });
  });
});
