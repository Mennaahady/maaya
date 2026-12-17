/** The map's back button returns to the screen it was opened from, where the person had got to. */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { placesCopy } from './places-copy';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
// Stands in for the map, with a way to say its pictures are not arriving.
vi.mock('./places-map', () => ({ default: ({ onTiles }: { onTiles?: (failed: boolean) => void }) => <button type="button" data-testid="map" onClick={() => onTiles?.(true)}>fail tiles</button> }));


afterEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

const press = (user: ReturnType<typeof userEvent.setup>, name: string) => user.click(screen.getByRole('button', { name }));
const title = () => screen.getByRole('heading', { name: placesCopy.en.title });

describe('leaving the map', () => {
  it('goes back to Explore, at the same place in it, without adding to the history', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await press(user, copy.en.explore);
    const app = document.getElementById('app')!;
    let top = 320;
    Object.defineProperty(app, 'scrollTop', { configurable: true, get: () => top, set: value => { top = value; } });
    const length = window.history.length;
    await press(user, copy.en.openMap);
    expect(title()).toBeInTheDocument();
    expect(top).toBe(0);
    await press(user, placesCopy.en.backExplore);
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: copy.en.learnTitle })).toBeInTheDocument());
    expect(top).toBe(320);
    expect(window.location.hash).toBe('#explore');
    expect(window.history.length).toBe(length + 1);
  });

  it('goes back Home when it was opened from Home', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByLabelText(copy.en.ask), 'pharmacy near me');
    await press(user, copy.en.go);
    await press(user, placesCopy.en.back);
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: copy.en.title })).toBeInTheDocument());
  });

  it('goes Home when the map was the first thing opened', async () => {
    window.history.replaceState(null, '', '/#places');
    const user = userEvent.setup();
    render(<HomeScreen />);
    await screen.findByRole('heading', { name: placesCopy.en.title });
    await press(user, placesCopy.en.back);
    expect(screen.getByRole('heading', { level: 1, name: copy.en.title })).toBeInTheDocument();
  });
});

describe('a map whose pictures do not load', () => {
  it('says so, and keeps the list and search', async () => {
    window.history.replaceState(null, '', '/#places');
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(await screen.findByTestId('map'));
    expect(screen.getByText(placesCopy.en.tilesFailed)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: placesCopy.en.search })).toBeEnabled();
  });
});
