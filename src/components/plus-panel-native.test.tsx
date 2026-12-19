import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend } from '@/test/fake-backend';
import { StoreError, reportPurchase, syncPurchases, type StoreBridge, type StoreTransaction } from '@/features/plus/store-client';
import { PlusPanel } from './plus-panel';

afterEach(() => vi.unstubAllGlobals());

const tx: StoreTransaction = { store: 'apple', productId: 'com.maayaapp.app.plus.month', proof: 'jws-1', finishId: '2000001' };
const prices = { month: '$1.99', year: '$19.99' };
const signedIn = (over = {}) => fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: '11111111-2222-4333-8444-555555555555', email: null }), accessToken: vi.fn().mockResolvedValue('tok'), ...over });

function bridge(over: Partial<StoreBridge> = {}): StoreBridge {
  return {
    store: 'apple',
    prices: vi.fn().mockResolvedValue(prices),
    buy: vi.fn().mockResolvedValue(tx),
    held: vi.fn().mockResolvedValue([]),
    finish: vi.fn().mockResolvedValue(undefined),
    onArrival: vi.fn().mockResolvedValue(() => {}),
    ...over,
  };
}
const server = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => Response.json(body, { status })));

describe('PlusPanel inside the app', () => {
  it('shows the store’s own prices and no website line, no card prices and no code box', async () => {
    render(<PlusPanel language="en" backend={signedIn()} bridge={bridge()} />);
    expect(await screen.findByRole('button', { name: '1 month · $1.99' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '12 months · $19.99' })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/maayaapp\.com|website|EGP/i);
    expect(screen.queryByRole('button', { name: 'I have a code' })).not.toBeInTheDocument();
    expect(screen.getByText(/pay once, with your Apple account/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restore purchases' })).toBeInTheDocument();
  });

  it('names Google Play on Android', async () => {
    render(<PlusPanel language="en" backend={signedIn()} bridge={bridge({ store: 'google' })} />);
    expect(await screen.findByText(/pay once, with Google Play/i)).toBeInTheDocument();
  });

  it('says it is not available, with a way to try again, when the store gives no prices', async () => {
    const prices = vi.fn().mockResolvedValueOnce(null).mockResolvedValue({ month: '$1.99', year: '$19.99' });
    render(<PlusPanel language="en" backend={signedIn()} bridge={bridge({ prices })} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/store prices could not be loaded/i);
    expect(screen.queryByRole('button', { name: /1 month/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: '1 month · $1.99' })).toBeInTheDocument();
  });

  it('buys: opens the store with the account, sends the proof to our server, closes the purchase and shows Plus on', async () => {
    server(200, { status: 'granted', finish: true });
    const b = bridge();
    const plusUntil = vi.fn().mockResolvedValueOnce({ ok: true, value: null }).mockResolvedValue({ ok: true, value: '2027-01-20T10:00:00Z' });
    render(<PlusPanel language="en" backend={signedIn({ plusUntil })} bridge={b} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month · \$1\.99/ }));
    expect(await screen.findByText(/Plus is on until 20 January 2027/)).toBeInTheDocument();
    expect(b.buy).toHaveBeenCalledWith('month', '11111111-2222-4333-8444-555555555555');
    expect(b.finish).toHaveBeenCalledWith(tx);
    const [url, init] = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/plus/purchase');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer tok' });
    expect(JSON.parse(String(init.body))).toEqual({ store: 'apple', proof: 'jws-1', productId: 'com.maayaapp.app.plus.month' });
    expect(screen.getByText('Thank you. Plus is on.')).toBeInTheDocument();
  });

  it('says nothing when the person closes the store sheet, and leaves the buttons ready', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    render(<PlusPanel language="en" backend={signedIn()} bridge={bridge({ buy: vi.fn().mockRejectedValue(new StoreError('cancelled')) })} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /12 months/ })).toBeEnabled());
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('shows the waiting state when the store holds the payment, and the failed state when it fails', async () => {
    const { unmount } = render(<PlusPanel language="en" backend={signedIn()} bridge={bridge({ buy: vi.fn().mockRejectedValue(new StoreError('pending')) })} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    expect(await screen.findByText(/waiting for the store/i)).toBeInTheDocument();
    unmount();
    render(<PlusPanel language="en" backend={signedIn()} bridge={bridge({ buy: vi.fn().mockRejectedValue(new StoreError('failed')) })} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    expect(await screen.findByText(/could not confirm the purchase yet/i)).toBeInTheDocument();
  });

  it('keeps the purchase open and says so when our server cannot confirm it', async () => {
    server(503, { status: 'unavailable', finish: false });
    const b = bridge();
    render(<PlusPanel language="en" backend={signedIn()} bridge={b} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    expect(await screen.findByText(/could not confirm the purchase yet/i)).toBeInTheDocument();
    expect(b.finish).not.toHaveBeenCalled();
  });

  it('explains a purchase made with another account, and a refunded one', async () => {
    server(403, { status: 'wrong-account', finish: false });
    const { unmount } = render(<PlusPanel language="en" backend={signedIn()} bridge={bridge()} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    expect(await screen.findByText(/different Ma’aya account/)).toBeInTheDocument();
    unmount();
    server(409, { status: 'refunded', finish: true });
    render(<PlusPanel language="en" backend={signedIn()} bridge={bridge()} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    expect(await screen.findByText(/was refunded/)).toBeInTheDocument();
  });

  it('asks to sign in when there is no sign-in, without opening the store', async () => {
    const b = bridge();
    render(<PlusPanel language="en" backend={fakeBackend()} bridge={b} />);
    await userEvent.click(await screen.findByRole('button', { name: /1 month/ }));
    expect(await screen.findByText(/sign in again/i)).toBeInTheDocument();
    expect(b.buy).not.toHaveBeenCalled();
  });

  it('restores: finds an earlier purchase and turns Plus on', async () => {
    server(200, { status: 'granted', finish: true });
    const held = vi.fn().mockResolvedValueOnce([]).mockResolvedValue([tx]);
    const plusUntil = vi.fn().mockResolvedValueOnce({ ok: true, value: null }).mockResolvedValue({ ok: true, value: '2027-02-01T10:00:00Z' });
    render(<PlusPanel language="en" backend={signedIn({ plusUntil })} bridge={bridge({ held })} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Restore purchases' }));
    expect(await screen.findByText('Your purchase was found. Plus is on.')).toBeInTheDocument();
    expect(held).toHaveBeenLastCalledWith(true);
    expect(await screen.findByText(/Plus is on until 1 February 2027/)).toBeInTheDocument();
  });

  it('restores nothing when the store has nothing', async () => {
    render(<PlusPanel language="en" backend={signedIn()} bridge={bridge()} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Restore purchases' }));
    expect(await screen.findByText('No earlier purchase was found for this account.')).toBeInTheDocument();
  });

  it('sends a purchase the store still held open from before when the screen opens', async () => {
    server(200, { status: 'granted', finish: true });
    const b = bridge({ held: vi.fn().mockResolvedValue([tx]) });
    const plusUntil = vi.fn().mockResolvedValueOnce({ ok: true, value: null }).mockResolvedValue({ ok: true, value: '2027-03-01T10:00:00Z' });
    render(<PlusPanel language="en" backend={signedIn({ plusUntil })} bridge={b} />);
    await waitFor(() => expect(b.finish).toHaveBeenCalledWith(tx));
    expect(await screen.findByText(/Plus is on until 1 March 2027/)).toBeInTheDocument();
  });

  it('keeps the app’s Restore button for someone who already has Plus', async () => {
    render(<PlusPanel language="en" backend={signedIn({ plusUntil: vi.fn().mockResolvedValue({ ok: true, value: '2027-12-09T10:00:00Z' }) })} bridge={bridge()} />);
    expect(await screen.findByRole('button', { name: 'Add more time' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restore purchases' })).toBeInTheDocument();
  });

  it('speaks Egyptian Arabic', async () => {
    render(<PlusPanel language="ar" backend={signedIn()} bridge={bridge()} />);
    expect(await screen.findByRole('button', { name: 'شهر · $1.99' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'استرجع مشترياتي' })).toBeInTheDocument();
    expect(screen.getByText(/بتدفع مرة واحدة من حساب أبل/)).toBeInTheDocument();
  });
});

describe('reportPurchase and syncPurchases', () => {
  it('maps the server’s answers, keeping a purchase open unless the server says it is settled', async () => {
    const answer = (status: number, body: unknown) => (async () => Response.json(body, { status })) as never;
    expect(await reportPurchase('t', tx, answer(200, { status: 'already', finish: true }))).toEqual({ ok: true, status: 'already', finish: true });
    expect(await reportPurchase('t', tx, answer(202, { status: 'pending', finish: false }))).toEqual({ ok: false, reason: 'pending', finish: false });
    expect(await reportPurchase('t', tx, answer(409, { status: 'revoked', finish: true }))).toEqual({ ok: false, reason: 'revoked', finish: true });
    expect(await reportPurchase('t', tx, answer(401, {}))).toEqual({ ok: false, reason: 'sign-in', finish: false });
    expect(await reportPurchase('t', tx, answer(429, {}))).toEqual({ ok: false, reason: 'busy', finish: false });
    expect(await reportPurchase('t', tx, answer(503, { status: 'unavailable', finish: true }))).toMatchObject({ ok: false, reason: 'unavailable' });
    expect(await reportPurchase('t', tx, (async () => { throw new Error('offline'); }) as never)).toEqual({ ok: false, reason: 'unavailable', finish: false });
  });

  it('closes only what the server settled', async () => {
    const b = bridge();
    const replies = [{ status: 200, body: { status: 'granted', finish: true } }, { status: 503, body: { status: 'unavailable', finish: false } }];
    const fetcher = vi.fn(async () => { const next = replies.shift()!; return Response.json(next.body, { status: next.status }); });
    const second = { ...tx, finishId: '2000002', proof: 'jws-2' };
    const summary = await syncPurchases(b, 't', [tx, second], fetcher as never);
    expect(summary).toMatchObject({ granted: 1, failed: 1 });
    expect(b.finish).toHaveBeenCalledTimes(1);
    expect(b.finish).toHaveBeenCalledWith(tx);
  });
});
