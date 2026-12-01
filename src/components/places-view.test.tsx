import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlacesView } from './places-view';
import type { PlaceRatingReport } from '@/lib/reviews/ratings';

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

const twoMarkets = [
  { type: 'node', id: 1, lat: 30.06, lon: 31.25, tags: { shop: 'supermarket', name: 'Far Market' } },
  { type: 'node', id: 2, lat: 30.0445, lon: 31.2358, tags: { shop: 'supermarket', name: 'Near Market' } },
];

describe('Place ratings', () => {
  it('says there are no ratings from people yet, and offers no sort order', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    render(<PlacesView language="en" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    await screen.findAllByRole('listitem');
    expect(screen.getByText(/no ratings from people yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /best rated by people/i })).not.toBeInTheDocument();
  });

  it('shows people’s rating only for a place enough people rated, and can order by it', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const at = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    const ratings: PlaceRatingReport[] = ['a', 'b', 'c', 'd', 'e'].map(accountId => ({ accountId, placeId: 'osm-node-1', stars: 5, at }));
    render(<PlacesView language="en" ratings={ratings} onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    const names = () => screen.getAllByRole('listitem').map(item => item.querySelector('b')?.textContent);
    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    expect(names()).toEqual(['Near Market', 'Far Market']);
    expect(screen.getAllByText(/people rate it 5 out of 5, from 5 people/i)).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /best rated by people/i }));
    expect(names()).toEqual(['Far Market', 'Near Market']);
  });

  it('looks up a Google rating only when asked, labelled as not checked by us', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn<(url: string, init?: { body?: string }) => Promise<unknown>>(async url => (url.includes('place-rating')
      ? { ok: true, status: 200, json: async () => ({ kind: 'rating', rating: { provider: 'google', name: 'Near Market', rating: 4.3, count: 812, url: 'https://maps.google.com/?cid=1', fetchedAt: '2026-12-01T10:00:00Z' } }) }
      : response(twoMarkets)));
    vi.stubGlobal('fetch', fetchMock);
    render(<PlacesView language="en" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    await screen.findAllByRole('listitem');
    expect(fetchMock.mock.calls.some(call => String(call[0]).includes('place-rating'))).toBe(false);
    await user.click(screen.getAllByRole('button', { name: /show google rating/i })[0]);
    expect(await screen.findByText(/google rating: 4.3 out of 5, from 812 ratings/i)).toBeInTheDocument();
    expect(screen.getByText(/not checked by us. matched by name and position/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Google' })).toHaveAttribute('href', 'https://maps.google.com/?cid=1');
    const ratingCall = fetchMock.mock.calls.find(call => String(call[0]).includes('place-rating'));
    const body = JSON.parse(ratingCall?.[1]?.body ?? '{}');
    expect(body).toMatchObject({ name: 'Near Market' });
  });

  it('says plainly when Google ratings are off, none match, or the request fails', async () => {
    const user = userEvent.setup();
    const answers = [{ kind: 'unavailable' }, { kind: 'none' }];
    const fetchMock = vi.fn(async (url: string) => {
      if (!url.includes('place-rating')) return response([...twoMarkets, { type: 'node', id: 4, lat: 30.047, lon: 31.238, tags: { shop: 'supermarket', name: 'Third Market' } }]);
      const next = answers.shift();
      if (!next) throw new Error('offline');
      return { ok: true, status: 200, json: async () => next };
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<PlacesView language="en" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    await screen.findAllByRole('listitem');
    await user.click(screen.getAllByRole('button', { name: /show google rating/i })[0]);
    expect(await screen.findByText(/google ratings are not switched on/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /show google rating/i })[0]);
    expect(await screen.findByText(/no matching google rating/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /show google rating/i })[0]);
    expect(await screen.findAllByText(/google ratings are not switched on/i)).toHaveLength(2);
  });

  it('offers no Google lookup for a place the person added, or one with no name', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([{ type: 'node', id: 3, lat: 30.045, lon: 31.236, tags: { shop: 'supermarket' } }])));
    render(<PlacesView language="en" onBack={() => {}} />);
    await user.type(screen.getByLabelText(/name \(optional\)/i), 'Hassan kiosk');
    await user.click(screen.getByRole('button', { name: /add at the middle of the map/i }));
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    await screen.findAllByRole('listitem');
    expect(screen.queryByRole('button', { name: /show google rating/i })).not.toBeInTheDocument();
  });
});

