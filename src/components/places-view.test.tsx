import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlacesView } from './places-view';

// Leaflet needs a real browser layout. The map is a stub here; the logic around it is what is tested.
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

const response = (elements: unknown[]) => ({ ok: true, status: 200, json: async () => ({ elements }) });

afterEach(() => { vi.unstubAllGlobals(); });

describe('Places view', () => {
  it('starts honest: no places listed before a search, and says what to do', async () => {
    render(<PlacesView language="en" onBack={() => {}} />);
    expect(await screen.findByTestId('map')).toBeInTheDocument();
    expect(screen.getByText(/move the map to your area/i)).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('discloses what a search sends and that results are not checked by us', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([{ type: 'node', id: 1, lat: 30.045, lon: 31.236, tags: { shop: 'supermarket', name: 'Carrefour' } }])));
    render(<PlacesView language="en" onBack={() => {}} />);
    expect(screen.getByText(/not your exact location/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    const list = await screen.findByRole('list');
    expect(within(list).getByText('Carrefour')).toBeInTheDocument();
    expect(within(list).getByText(/not checked by us/i)).toBeInTheDocument();
    expect(within(list).getByRole('link', { name: /directions/i })).toHaveAttribute('href', expect.stringContaining('google.com/maps/dir'));
  });

  it('lists the closest place first', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([
      { type: 'node', id: 1, lat: 30.06, lon: 31.25, tags: { shop: 'supermarket', name: 'Far Market' } },
      { type: 'node', id: 2, lat: 30.0445, lon: 31.2358, tags: { shop: 'supermarket', name: 'Near Market' } },
    ])));
    render(<PlacesView language="en" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    const names = (await screen.findAllByRole('listitem')).map(item => item.querySelector('b')?.textContent);
    expect(names).toEqual(['Near Market', 'Far Market']);
  });

  it('says so when nothing is found, and when the data service fails', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValueOnce(response([])).mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);
    render(<PlacesView language="en" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findByText(/nothing found around here/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/did not load/i);
  });

  it('does not search when every kind is switched off', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<PlacesView language="en" onBack={() => {}} />);
    for (const box of screen.getAllByRole('checkbox')) await user.click(box);
    expect(screen.getByRole('button', { name: /find places here/i })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(/at least one kind/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('filters the list by kind', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([
      { type: 'node', id: 1, lat: 30.045, lon: 31.236, tags: { shop: 'supermarket', name: 'Market' } },
      { type: 'node', id: 2, lat: 30.045, lon: 31.236, tags: { amenity: 'atm', name: 'Cash point' } },
    ])));
    render(<PlacesView language="en" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    await user.click(screen.getByRole('checkbox', { name: /supermarkets/i }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.queryByText('Market')).not.toBeInTheDocument();
  });

  it('adds a place the person knows, labelled as theirs and kept in this page only', async () => {
    const user = userEvent.setup();
    render(<PlacesView language="en" onBack={() => {}} />);
    await user.type(screen.getByLabelText(/name \(optional\)/i), 'Hassan kiosk');
    await user.click(screen.getByRole('button', { name: /add at the middle of the map/i }));
    expect(screen.getByText('Hassan kiosk')).toBeInTheDocument();
    expect(screen.getAllByText(/added by you/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/added in this page/i)).toBeInTheDocument();
  });

  it('asks for location only on the button, and explains a refusal', async () => {
    const user = userEvent.setup();
    const getCurrentPosition = vi.fn((_ok: unknown, fail: (e: { code: number; PERMISSION_DENIED: number }) => void) => fail({ code: 1, PERMISSION_DENIED: 1 }));
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
    render(<PlacesView language="en" onBack={() => {}} />);
    expect(getCurrentPosition).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /use my location/i }));
    expect(getCurrentPosition).toHaveBeenCalledOnce();
    expect(await screen.findByText(/location is blocked/i)).toBeInTheDocument();
  });

  it('renders in Arabic and goes back', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<PlacesView language="ar" onBack={onBack} />);
    expect(screen.getByRole('heading', { name: /دوّر على مكان قريب/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /ارجع للرئيسية/ }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
