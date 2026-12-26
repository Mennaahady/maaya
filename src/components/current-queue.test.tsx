import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend } from '@/test/fake-backend';
import { CurrentQueuePanel } from './current-queue';

const NOW = new Date('2026-12-17T10:00:00Z');
const rows = [
  { officeId: 'heliopolis' as const, wait: 'under-30' as const, people: 1, officePeople: 2, latestAt: '2026-12-17T09:55:00Z', validUntil: '2026-12-17T10:20:00Z' },
  { officeId: 'heliopolis' as const, wait: 'over-2h' as const, people: 1, officePeople: 2, latestAt: '2026-12-17T09:55:00Z', validUntil: '2026-12-17T10:20:00Z' },
];
const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });
const later = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
let visibility = 'visible';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const panel = (backend: ReturnType<typeof fakeBackend>, signedIn = false) => render(<CurrentQueuePanel language="en" officeId="heliopolis" backend={backend} signedIn={signedIn} onSignIn={() => {}} />);

describe('right now at an office', () => {
  it('shows the spread, the count, the age and that people disagree', async () => {
    const backend = fakeBackend();
    vi.mocked(backend.listCurrentQueue).mockResolvedValue({ ok: true, value: rows });
    panel(backend);
    await flush();
    expect(screen.getByText('From 2 people in the last hour:')).toBeTruthy();
    expect(screen.getByText('under 30 minutes: 1')).toBeTruthy();
    expect(screen.getByText('over 2 hours: 1')).toBeTruthy();
    expect(screen.getByText(/They do not agree/)).toBeTruthy();
    expect(screen.getByText(/Newest 5 minutes ago/)).toBeTruthy();
  });

  it('asks every minute while the screen is visible and stops in the background', async () => {
    const backend = fakeBackend();
    panel(backend);
    await flush();
    await later(60_000);
    expect(backend.listCurrentQueue).toHaveBeenCalledTimes(2);
    visibility = 'hidden';
    await later(180_000);
    expect(backend.listCurrentQueue).toHaveBeenCalledTimes(2);
    visibility = 'visible';
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(backend.listCurrentQueue).toHaveBeenCalledTimes(3);
  });

  it('drops a stale total even when the next fetch fails', async () => {
    const backend = fakeBackend();
    vi.mocked(backend.listCurrentQueue).mockResolvedValueOnce({ ok: true, value: rows }).mockResolvedValue({ ok: false, reason: 'failed' });
    panel(backend);
    await flush();
    await later(21 * 60_000);
    expect(screen.queryByText(/From 2 people/)).toBeNull();
    expect(screen.getByText(/Current wait unavailable/)).toBeTruthy();
    expect(screen.getByText(/Last checked/)).toBeTruthy();
  });

  it('says unavailable offline rather than showing an old number as now', async () => {
    const backend = fakeBackend();
    vi.mocked(backend.listCurrentQueue).mockResolvedValue({ ok: true, value: rows });
    panel(backend);
    await flush();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    await act(async () => { window.dispatchEvent(new Event('offline')); });
    expect(screen.queryByText(/From 2 people/)).toBeNull();
    expect(screen.getByText(/Current wait unavailable/)).toBeTruthy();
  });

  it('lets a signed-in person say how it is, and take it back', async () => {
    const backend = fakeBackend();
    vi.mocked(backend.listMyQueueNow).mockResolvedValueOnce({ ok: true, value: [] }).mockResolvedValue({ ok: true, value: [{ id: 'q1', officeId: 'heliopolis', wait: '1-2h', at: NOW.toISOString() }] });
    panel(backend, true);
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'I’m here now' }));
    fireEvent.click(screen.getByLabelText('1 to 2 hours'));
    fireEvent.click(screen.getByRole('button', { name: 'Send it' }));
    await flush();
    expect(backend.submitQueueNow).toHaveBeenCalledWith('heliopolis', '1-2h');
    fireEvent.click(screen.getByRole('button', { name: 'Take it back' }));
    await flush();
    expect(backend.withdrawQueueNow).toHaveBeenCalledWith('q1');
  });
});
