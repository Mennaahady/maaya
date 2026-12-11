import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { giveAiConsent } from '@/lib/consent/ai-consent';
import { resetDirectoryCache } from '@/lib/places/directory';

vi.mock('@/lib/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

afterEach(() => { vi.unstubAllGlobals(); window.localStorage.clear(); resetDirectoryCache(); });

const heading = () => document.getElementById('view-title')?.textContent ?? '';
const back = () => { window.history.back(); };
const forward = () => { window.history.forward(); };
const openHelp = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getAllByRole('button', { name: /get help/i })[0]);

describe('The back button', () => {
  it('goes back to the screen before, and forward again, without leaving the app', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    const home = heading();
    await openHelp(user);
    expect(window.location.hash).toBe('#help');
    const help = heading();
    await user.click(screen.getByRole('button', { name: /share/i, current: false }));
    expect(window.location.hash).toBe('#share');

    back();
    await waitFor(() => expect(heading()).toBe(help));
    back();
    await waitFor(() => expect(heading()).toBe(home));
    expect(window.location.hash).toBe('');
    forward();
    await waitFor(() => expect(heading()).toBe(help));
  });

  it('adds one step per screen, not one per press', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    const push = vi.spyOn(window.history, 'pushState');
    await openHelp(user);
    await openHelp(user);
    await openHelp(user);
    expect(push).toHaveBeenCalledTimes(1);
    push.mockRestore();
  });

  it('opens on the screen named in the address, as after a reload or coming back from the privacy page', async () => {
    window.history.replaceState(null, '', '/#places');
    render(<HomeScreen />);
    expect(await screen.findByRole('combobox', { name: /what are you looking for/i })).toBeInTheDocument();
  });

  it('ignores an address that names no screen', () => {
    window.history.replaceState(null, '', '/#access_token=abc');
    render(<HomeScreen />);
    expect(screen.getByLabelText(/start with what.s on your mind/i)).toBeInTheDocument();
  });

  it('does not send a question to the assistant again when going back to it', async () => {
    giveAiConsent(window.localStorage);
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ kind: 'not-covered' }) });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByLabelText(/start with what.s on your mind/i), 'I lost my national ID');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    // The help screen also reads the partner list; only questions to the AI are counted.
    const asked = () => fetchMock.mock.calls.filter(call => String(call[0]).includes('/api/agent')).length;
    await waitFor(() => expect(asked()).toBe(1));
    await user.click(screen.getByRole('button', { name: /share/i, current: false }));
    back();
    await waitFor(() => expect(window.location.hash).toBe('#help'));
    await screen.findByText('Ask Ma’aya');
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(asked()).toBe(1);
  });

  it('offers everyday local needs, none of them paid, each opening the map on it', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /explore experiences/i }));
    const box = screen.getByRole('complementary', { name: /good local finds/i });
    expect(box).toHaveTextContent(/nothing in this list is paid for/i);
    expect(box).not.toHaveTextContent(/paid partner/i);
    expect(within(box).getAllByRole('button')).toHaveLength(6);
    await user.click(within(box).getByRole('button', { name: /pharmacies/i }));
    expect(screen.getByRole('combobox', { name: /what are you looking for/i })).toHaveTextContent('Pharmacies');
    back();
    await waitFor(() => expect(screen.getByRole('complementary', { name: /good local finds/i })).toBeInTheDocument());
  });

  it('comes back from the map to where the person was', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /explore experiences/i }));
    await user.click(screen.getByRole('button', { name: /find a place near me/i }));
    expect(window.location.hash).toBe('#places');
    back();
    await waitFor(() => expect(screen.getByRole('button', { name: /find a place near me/i })).toBeInTheDocument());
  });
});
