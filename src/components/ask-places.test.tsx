import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { giveAiConsent } from '@/features/consent/ai-consent';
import { resetDirectoryCache } from '@/features/places/directory';
import { dropdown } from '@/test/dropdown';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

const index = { release: '2026-11-18.0', builtOn: '2026-12-02', source: 'Overture', license: 'CDLA-Permissive-2.0', cell: 0.02, bounds: { south: 29.75, west: 30.85, north: 30.3, east: 31.75 }, tiles: 1, places: 2, counts: {} };
const tile = [
  ['p1', 'plumber', 30.0446, 31.2359, 'Hassan Plumbing', 'سباكة حسن', '+201001234567', 80],
  ['s1', 'school', 30.0447, 31.236, 'Nile School', '', '', 80],
];
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const stub = () => {
  const mock = vi.fn(async (url: string) => (url === '/places/index.json' ? ok(index) : url.startsWith('/places/tiles/') ? ok(tile) : url.includes('/api/agent') ? ok({ kind: 'not-covered' }) : ok({ elements: [] })));
  vi.stubGlobal('fetch', mock);
  return mock;
};
const outside = (mock: ReturnType<typeof stub>) => mock.mock.calls.map(call => call[0]).filter(url => !url.startsWith('/places/'));

afterEach(() => { vi.unstubAllGlobals(); window.localStorage.clear(); resetDirectoryCache(); });

async function ask(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(screen.getByLabelText(/start with what.s on your mind/i), text);
  await user.click(screen.getByRole('button', { name: /find my next step/i }));
}

describe('Asking for a place at the top of the home page', () => {
  it('opens the map on that kind and lists the built-in directory at once, sending nothing anywhere', async () => {
    giveAiConsent(window.localStorage);
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await ask(user, 'find me a plumber near me');
    expect(await screen.findByText('Hassan Plumbing')).toBeInTheDocument();
    expect(screen.queryByText('Nile School')).not.toBeInTheDocument();
    expect(dropdown(/what are you looking for/i)).toHaveTextContent('Plumbers and plumbing shops');
    expect(screen.getByText(/from the built-in directory around the middle of the map/i)).toBeInTheDocument();
    // Not the AI, not OpenStreetMap: only this site's own files, even though the person agreed to the AI earlier.
    expect(outside(mock)).toEqual([]);
  });

  it('asks OpenStreetMap only once the person presses the button', async () => {
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await ask(user, 'Find a school or nursery near me');
    expect(await screen.findByText('Nile School')).toBeInTheDocument();
    expect(dropdown(/what are you looking for/i)).toHaveTextContent('Everything in Education');
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    await vi.waitFor(() => expect(outside(mock).length).toBeGreaterThan(0));
    expect(screen.queryByText(/from the built-in directory around the middle/i)).not.toBeInTheDocument();
  });

  it('works in Arabic', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), { target: { value: 'ar' } });
    await user.type(screen.getByLabelText('ابدأ من اللي في بالك'), 'عايز سباك');
    await user.click(screen.getByRole('button', { name: /اعرف خطوتك الجاية/ }));
    const list = await screen.findByRole('list');
    expect(within(list).getByText('سباكة حسن')).toBeInTheDocument();
  });

  it('keeps a paperwork question on the help page, with the map offered beside it when a place is named too', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await ask(user, 'I lost my national ID, is there a bank nearby');
    expect(screen.getByRole('radio', { name: /replace a lost national id card/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show banks and atms on the map/i }));
    expect(dropdown(/what are you looking for/i)).toHaveTextContent('Banks and ATMs');
  });

  it('opens the map on the everyday set from the home card, with nothing asked', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await ask(user, 'pharmacy near me');
    await screen.findByText(/from the built-in directory around the middle/i);
    await user.click(screen.getByRole('button', { name: /back to home/i }));
    await user.click(screen.getByRole('button', { name: /explore experiences/i }));
    await user.click(screen.getByRole('button', { name: /open map/i }));
    expect(dropdown(/what are you looking for/i)).toHaveTextContent('Everyday essentials');
    expect(screen.queryByText(/from the built-in directory around the middle/i)).not.toBeInTheDocument();
  });
});
