import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { listenForLinks } from '@/infrastructure/native/app-links';
import { closeExternal } from '@/infrastructure/native/browser';
import { cancelJourneyReminder, scheduleJourneyReminder } from '@/infrastructure/native/reminders';
import { shareProcedure } from '@/infrastructure/native/share';
import { fakeBackend } from '@/test/fake-backend';
import HomeScreen from './home-screen';

// This file runs the screen as the store app: the platform says native, and the phone pieces are stand-ins.
vi.mock('@/infrastructure/native/platform', async importOriginal => ({ ...(await importOriginal<typeof import('@/infrastructure/native/platform')>()), isNative: () => true }));
vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('@/infrastructure/native/share', () => ({ shareProcedure: vi.fn().mockResolvedValue('shared') }));
vi.mock('@/infrastructure/native/reminders', () => ({
  remindersAvailable: () => true,
  scheduleJourneyReminder: vi.fn(),
  cancelJourneyReminder: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@/infrastructure/native/app-links', () => ({ listenForLinks: vi.fn().mockResolvedValue(() => {}), listenForBack: vi.fn().mockResolvedValue(() => {}) }));
vi.mock('@/infrastructure/native/browser', () => ({ closeExternal: vi.fn().mockResolvedValue(undefined), openExternal: vi.fn() }));

beforeEach(() => {
  vi.mocked(getBackend).mockReturnValue(null);
  vi.mocked(scheduleJourneyReminder).mockResolvedValue({ ok: true, at: '2026-12-03T10:00:00.000Z' });
});
afterEach(() => { window.localStorage.clear(); vi.clearAllMocks(); });

async function openSupported(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
  await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
  await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
}

describe('the store app', () => {
  it('offers to share the sourced steps with the phone’s share sheet', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openSupported(user);
    await user.click(await screen.findByRole('button', { name: /share these steps/i }));
    expect(shareProcedure).toHaveBeenCalledWith(expect.objectContaining({ id: 'remote-general-poa-cases' }), 'en');
  });

  it('offers no share button when the steps are not shown', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.queryByRole('button', { name: /share these steps/i })).not.toBeInTheDocument();
  });

  it('sets a reminder for a saved journey, says when without naming the procedure, and can cancel it', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openSupported(user);
    await user.click(screen.getByRole('button', { name: /my journeys \+/i }));
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    await user.click(await screen.findByRole('button', { name: /remind me in 2 days/i }));
    expect(scheduleJourneyReminder).toHaveBeenCalledWith('en');
    expect(await screen.findByText(/we will remind you on 3 december/i)).toBeInTheDocument();
    expect(screen.getByText(/does not say which procedure/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel the reminder/i }));
    expect(cancelJourneyReminder).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /remind me in 2 days/i })).toBeInTheDocument();
  });

  it('says to turn notifications on when the person refused them, and when it failed', async () => {
    vi.mocked(scheduleJourneyReminder).mockResolvedValueOnce({ ok: false, reason: 'denied' }).mockResolvedValueOnce({ ok: false, reason: 'failed' });
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openSupported(user);
    await user.click(screen.getByRole('button', { name: /my journeys \+/i }));
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    await user.click(await screen.findByRole('button', { name: /remind me in 2 days/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/turn them on in your phone settings/i);
    await user.click(screen.getByRole('button', { name: /remind me in 2 days/i }));
    expect(await screen.findByText(/reminder could not be set/i)).toBeInTheDocument();
  });

  it('cancels the reminder when the journey is cleared', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openSupported(user);
    await user.click(screen.getByRole('button', { name: /my journeys \+/i }));
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    await user.click(await screen.findByRole('button', { name: /clear my journey/i }));
    expect(cancelJourneyReminder).toHaveBeenCalled();
  });

  it('finishes a sign-in when the app is opened from a maaya://auth link, then closes the browser sheet', async () => {
    const handleAuthLink = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ handleAuthLink }));
    render(<HomeScreen />);
    await vi.waitFor(() => expect(listenForLinks).toHaveBeenCalled());
    const callback = vi.mocked(listenForLinks).mock.calls[0][0];
    await callback('maaya://auth?code=abc');
    expect(handleAuthLink).toHaveBeenCalledWith('maaya://auth?code=abc');
    expect(closeExternal).toHaveBeenCalled();
  });

  it('leaves the browser sheet open when the link did not sign anyone in', async () => {
    const handleAuthLink = vi.fn().mockResolvedValue({ ok: false, reason: 'failed' });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ handleAuthLink }));
    render(<HomeScreen />);
    await vi.waitFor(() => expect(listenForLinks).toHaveBeenCalled());
    await vi.mocked(listenForLinks).mock.calls[0][0]('maaya://auth?error=access_denied');
    expect(closeExternal).not.toHaveBeenCalled();
  });

  it('does not listen for links while the backend is off', () => {
    render(<HomeScreen />);
    expect(listenForLinks).not.toHaveBeenCalled();
  });
});
