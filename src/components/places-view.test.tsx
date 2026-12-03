import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlacesView } from './places-view';
import type { PlaceRatingReport } from '@/lib/reviews/ratings';
import type { Place } from '@/lib/places/types';
import { fakeBackend } from '@/test/fake-backend';
import { resetDirectoryCache } from '@/lib/places/directory';
import { dropdown, optionLabels, pickOption } from '@/test/dropdown';

// Leaflet needs a real browser layout. The map is a stub here; the logic around it is what is tested.
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

const response = (elements: unknown[]) => ({ ok: true, status: 200, json: async () => ({ elements }) });

afterEach(() => { vi.unstubAllGlobals(); resetDirectoryCache(); });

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

  it('picks what to look for from one dropdown that starts on the everyday set, with no wall of buttons', async () => {
    render(<PlacesView language="en" audience="tourist" onBack={() => {}} />);
    expect(dropdown(/what are you looking for/i)).toHaveTextContent('Everyday essentials');
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    // One entry per kind, one per group, and the everyday set.
    const labels = await optionLabels(userEvent.setup(), /what are you looking for/i);
    expect(labels[0]).toBe('Everyday essentials');
    expect(labels).toHaveLength(22 + 6 + 1);
    expect(screen.getByText('Banks and ATMs, Supermarkets and groceries, Pharmacies, Hospitals')).toBeInTheDocument();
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
    await pickOption(user, /what are you looking for/i, 'Banks and ATMs');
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

describe('Place kinds', () => {
  it('groups the kinds in the dropdown and searches for the one chosen', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(response([
      { type: 'node', id: 1, lat: 30.0445, lon: 31.2358, tags: { craft: 'plumber', name: 'Hassan Plumbing' } },
      { type: 'node', id: 2, lat: 30.0446, lon: 31.2359, tags: { amenity: 'school', name: 'Nile School' } },
    ]));
    vi.stubGlobal('fetch', fetchMock);
    render(<PlacesView language="en" audience="egyptian" onBack={() => {}} />);
    await user.click(dropdown(/what are you looking for/i));
    for (const group of ['Money and offices', 'Shops and daily needs', 'Education', 'Health', 'Home repair', 'Cars']) expect(screen.getByRole('group', { name: group })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await pickOption(user, /what are you looking for/i, 'Plumbers and plumbing shops');
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    const list = await screen.findByRole('list');
    expect(within(list).getByText('Hassan Plumbing')).toBeInTheDocument();
    expect(within(list).queryByText('Nile School')).not.toBeInTheDocument();
    const queries = () => fetchMock.mock.calls.filter(call => String(call[1]?.body ?? '').startsWith('data=')).map(call => decodeURIComponent(String(call[1].body)));
    expect(queries()[0]).toContain('["craft"="plumber"]');
    expect(queries()[0]).not.toContain('["amenity"="school"]');

    // Choosing something not yet searched for says so, and sends nothing until the button is pressed.
    const sent = queries().length;
    await pickOption(user, /what are you looking for/i, 'Everything in Education');
    expect(screen.getByText(/press .find places here. to look for this/i)).toBeInTheDocument();
    expect(queries()).toHaveLength(sent);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findByText('Nile School')).toBeInTheDocument();
    expect(queries()[sent]).toContain('["amenity"="school"]');
    expect(screen.queryByText(/press .find places here. to look for this/i)).not.toBeInTheDocument();
  });

  it('offers every kind when adding a place, grouped, and names them in Arabic', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PlacesView language="en" onBack={() => {}} backend={fakeBackend()} signedIn />);
    const labels = await optionLabels(user, /what is it/i);
    expect(labels).toHaveLength(22);
    expect(labels).toEqual(expect.arrayContaining(['Electricians and electrical work', 'Kiosks and corner shops']));
    rerender(<PlacesView language="ar" onBack={() => {}} backend={fakeBackend()} signedIn />);
    expect(await optionLabels(user, /إيه هو؟/)).toContain('سباكين وأدوات صحية');
  });
});

describe('Place directory', () => {
  const index = { release: '2026-11-18.0', builtOn: '2026-12-02', source: 'Overture', license: 'CDLA-Permissive-2.0', cell: 0.02, bounds: { south: 29.75, west: 30.85, north: 30.3, east: 31.75 }, tiles: 1, places: 2, counts: {} };
  const tile = [
    ['d1', 'pharmacy', 30.0446, 31.2359, 'Seif Pharmacy', 'صيدلية سيف', '+20 100 123 4567', 90],
    ['d2', 'pharmacy', 30.0448, 31.2361, 'Ezaby Pharmacy', '', '', 70],
  ];
  const route = (osm: unknown[] = []) => vi.fn(async (url: string) => {
    if (url === '/places/index.json') return { ok: true, status: 200, json: async () => index };
    if (url.startsWith('/places/tiles/')) return { ok: true, status: 200, json: async () => tile };
    return { ok: true, status: 200, json: async () => ({ elements: osm }) };
  });

  it('lists directory places with a phone link, labelled as open data and not checked by us, and credits the source', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', route());
    render(<PlacesView language="en" audience="egyptian" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    const list = await screen.findByRole('list');
    expect(within(list).getByText('Seif Pharmacy')).toBeInTheDocument();
    expect(within(list).getByText('Ezaby Pharmacy')).toBeInTheDocument();
    expect(within(list).getAllByText(/overture maps open data/i).length).toBe(2);
    expect(within(list).getByRole('link', { name: /call \+20 100 123 4567/i })).toHaveAttribute('href', 'tel:+201001234567');
    expect(screen.getByText(/overture maps foundation/i)).toBeInTheDocument();
  });

  it('shows the directory even when the OpenStreetMap servers fail, and does not list a place twice', async () => {
    const user = userEvent.setup();
    const osm = [{ type: 'node', id: 9, lat: 30.04461, lon: 31.23591, tags: { amenity: 'pharmacy', name: 'Seif' } }];
    vi.stubGlobal('fetch', route(osm));
    render(<PlacesView language="en" audience="egyptian" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    const list = await screen.findByRole('list');
    expect(within(list).getAllByRole('listitem').filter(item => /pharmac/i.test(item.textContent ?? '') ).length).toBe(2);
    expect(within(list).queryByText('Seif')).not.toBeInTheDocument();

    resetDirectoryCache();
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url === '/places/index.json') return { ok: true, status: 200, json: async () => index };
      if (url.startsWith('/places/tiles/')) return { ok: true, status: 200, json: async () => tile };
      throw new Error('OpenStreetMap is busy');
    }));
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findByText('Seif Pharmacy')).toBeInTheDocument();
  });

  it('shows the directory places at once, without waiting for the slow OpenStreetMap servers', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url === '/places/index.json') return Promise.resolve({ ok: true, status: 200, json: async () => index });
      if (url.startsWith('/places/tiles/')) return Promise.resolve({ ok: true, status: 200, json: async () => tile });
      return new Promise(() => {});
    }));
    render(<PlacesView language="en" audience="egyptian" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findByText('Seif Pharmacy')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /looking/i })).toBeDisabled();
  });

  it('shows the closest 40 first and the rest on request, so a busy area is not a wall of rows', async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 100 }, (_, i) => ['m' + i, 'pharmacy', 30.0444 + i * 0.00005, 31.2357, 'Pharmacy ' + i, '', '', 80]);
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url === '/places/index.json') return { ok: true, status: 200, json: async () => index };
      if (url.startsWith('/places/tiles/')) return { ok: true, status: 200, json: async () => many };
      return { ok: true, status: 200, json: async () => ({ elements: [] }) };
    }));
    render(<PlacesView language="en" audience="egyptian" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    await screen.findByText('Pharmacy 0');
    expect(screen.getAllByText(/^Pharmacy [0-9]+$/)).toHaveLength(40);
    expect(screen.getByText(/showing the closest 40 of 100/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show 40 more/i }));
    expect(screen.getAllByText(/^Pharmacy [0-9]+$/)).toHaveLength(80);
    await user.click(screen.getByRole('button', { name: /show 20 more/i }));
    expect(screen.queryByRole('button', { name: /show [0-9]+ more/i })).not.toBeInTheDocument();
  });

  it('says the directory covers Greater Cairo when the map is somewhere else', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url === '/places/index.json' ? { ok: true, status: 200, json: async () => ({ ...index, bounds: { south: 10, west: 10, north: 11, east: 11 } }) } : { ok: true, status: 200, json: async () => ({ elements: [] }) })));
    const user = userEvent.setup();
    render(<PlacesView language="en" audience="egyptian" onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findByText(/directory covers greater cairo/i)).toBeInTheDocument();
  });
});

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

const sharedPlace = (over: Partial<Place> = {}): Place => ({ id: 'shared-p1', sharedId: 'p1', kind: 'fawry', nameEn: 'Hassan kiosk', lat: 30.0446, lng: 31.2359, source: 'shared', pending: true, confirmations: 1, ...over });
const search = async (user: ReturnType<typeof userEvent.setup>) => { await user.click(screen.getByRole('button', { name: /find places here/i })); await screen.findAllByRole('listitem'); };

describe('Places with a backend', () => {
  it('lists places people added next to the OpenStreetMap ones, labelled unconfirmed with their count', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const backend = fakeBackend({ listPlaces: vi.fn().mockResolvedValue({ ok: true, value: [sharedPlace()] }) });
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} onBack={() => {}} />);
    await search(user);
    expect(screen.getByText('Hassan kiosk')).toBeInTheDocument();
    expect(screen.getByText(/unconfirmed: 1 of 3 other people have confirmed it/i)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('shows added places even when the OpenStreetMap data does not load', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => ({}) }));
    const backend = fakeBackend({ listPlaces: vi.fn().mockResolvedValue({ ok: true, value: [sharedPlace()] }) });
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findByText('Hassan kiosk')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/did not load/i);
  });

  it('shows ratings from people fetched from the server, only for places with enough ratings', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const at = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    const server: PlaceRatingReport[] = ['a', 'b', 'c', 'd', 'e'].map(id => ({ accountId: id, placeId: 'osm-node-2', stars: 4, at }));
    const backend = fakeBackend({ listPlaceRatings: vi.fn().mockResolvedValue({ ok: true, value: server }) });
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} onBack={() => {}} />);
    await search(user);
    expect(screen.getAllByText(/people rate it 4 out of 5, from 5 people/i)).toHaveLength(1);
    expect(backend.listPlaceRatings).toHaveBeenCalledWith(['osm-node-1', 'osm-node-2']);
  });

  it('lets a signed-in person rate a place, and says when ratings show', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const backend = fakeBackend();
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} signedIn onBack={() => {}} />);
    await search(user);
    await user.click(screen.getAllByRole('button', { name: /rate this place/i })[0]);
    await user.click(screen.getByRole('button', { name: '4 out of 5' }));
    expect(backend.ratePlace).toHaveBeenCalledWith('osm-node-2', 4);
    expect(await screen.findByText(/ratings show once at least 5 different people/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '4 out of 5' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks a visitor to sign in instead of rating, confirming or reporting', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const backend = fakeBackend();
    const onSignIn = vi.fn();
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} onSignIn={onSignIn} onBack={() => {}} />);
    await search(user);
    await user.click(screen.getAllByRole('button', { name: /rate this place/i })[0]);
    await user.click(screen.getByRole('button', { name: '5 out of 5' }));
    expect(await screen.findByText(/sign in to rate, confirm or report places/i)).toBeInTheDocument();
    expect(backend.ratePlace).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /go to sign in/i }));
    expect(onSignIn).toHaveBeenCalledOnce();
  });

  it('confirms an added place, raising its count, and says plainly when it cannot', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])));
    const confirmPlace = vi.fn().mockResolvedValueOnce({ ok: true, value: undefined }).mockResolvedValueOnce({ ok: false, reason: 'failed' });
    const backend = fakeBackend({ confirmPlace, listPlaces: vi.fn().mockResolvedValue({ ok: true, value: [sharedPlace()] }) });
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} signedIn onBack={() => {}} />);
    await search(user);
    await user.click(screen.getByRole('button', { name: /this place is real/i }));
    expect(confirmPlace).toHaveBeenCalledWith('p1');
    expect(await screen.findByText(/your confirmation was counted/i)).toBeInTheDocument();
    expect(screen.getByText(/unconfirmed: 2 of 3/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /this place is real/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot confirm a place you added yourself/i);
  });

  it('offers to report every place: one someone added, and a listing nobody here wrote, with what it shows sent along', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const backend = fakeBackend({ listPlaces: vi.fn().mockResolvedValue({ ok: true, value: [sharedPlace()] }) });
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} signedIn onBack={() => {}} />);
    await search(user);
    const rows = screen.getAllByRole('listitem');
    for (const row of rows) expect(within(row).getByRole('button', { name: /^report$/i })).toBeInTheDocument();

    const added = rows.find(row => /unconfirmed|confirmed by/i.test(row.textContent ?? '')) as HTMLElement;
    await user.click(within(added).getByRole('button', { name: /^report$/i }));
    await user.click(within(added).getByRole('button', { name: /send report/i }));
    expect(backend.report).toHaveBeenLastCalledWith({ targetType: 'place', targetId: 'p1', reason: 'inaccurate', detail: '' });

    const listing = rows.find(row => /from openstreetmap/i.test(row.textContent ?? '')) as HTMLElement;
    await user.click(within(listing).getByRole('button', { name: /^report$/i }));
    expect(within(listing).getByText(/name, kind, phone number and position are sent/i)).toBeInTheDocument();
    await user.selectOptions(within(listing).getByRole('combobox'), 'private-info');
    await user.click(within(listing).getByRole('button', { name: /send report/i }));
    const sent = vi.mocked(backend.report).mock.calls.at(-1)?.[0];
    expect(sent).toMatchObject({ targetType: 'listing', reason: 'private-info' });
    expect(sent?.targetId).toMatch(/^osm-node-/);
    expect(sent?.detail).toMatch(/Supermarkets and groceries \| \d+\.\d+, \d+\.\d+/);
  });

  it('without accounts, points a listing to support with its code', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const user = userEvent.setup();
    render(<PlacesView language="en" onBack={() => {}} />);
    await search(user);
    expect(screen.queryByRole('button', { name: /^report$/i })).not.toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /wrong or private details/i });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]).toHaveAttribute('href', '/support');
    expect(links[0].closest('li')?.textContent).toMatch(/\(osm-node-\d+\)/);
  });

  it('shares a new place through the server when signed in, and keeps it local with a hint when not', async () => {
    const addPlace = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const backend = fakeBackend({ addPlace });
    const user = userEvent.setup();
    const signedIn = render(<PlacesView language="en" backend={backend} signedIn onBack={() => {}} />);
    await user.type(screen.getByLabelText(/name \(optional\)/i), 'Corner ATM');
    await pickOption(user, /what is it/i, 'Banks and ATMs');
    await user.click(screen.getByRole('button', { name: /add at the middle of the map/i }));
    expect(addPlace).toHaveBeenCalledWith({ kind: 'bank', name: 'Corner ATM', lat: expect.any(Number), lng: expect.any(Number) });
    expect(await screen.findByText(/unconfirmed until 3 other people confirm it/i)).toBeInTheDocument();
    expect(screen.getByText('Corner ATM')).toBeInTheDocument();
    signedIn.unmount();

    const out = fakeBackend({ addPlace: vi.fn() });
    render(<PlacesView language="en" backend={out} onBack={() => {}} />);
    expect(screen.getByText(/you are not signed in, so a place you add stays on this page/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/name \(optional\)/i), 'Local pin');
    await user.click(screen.getByRole('button', { name: /add at the middle of the map/i }));
    expect(out.addPlace).not.toHaveBeenCalled();
    expect(screen.getByText('Local pin')).toBeInTheDocument();
  });

  it('says when a shared place did not save', async () => {
    const backend = fakeBackend({ addPlace: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) });
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} signedIn onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /add at the middle of the map/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/did not save/i);
  });

  it('shows no rating, confirm or report controls without a backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const user = userEvent.setup();
    render(<PlacesView language="en" onBack={() => {}} />);
    await search(user);
    expect(screen.queryByRole('button', { name: /rate this place|this place is real|^report$/i })).not.toBeInTheDocument();
  });
});

describe('blocking from the map list', () => {
  it('is offered only on places a person added, and takes the place off the list', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(twoMarkets)));
    const listPlaces = vi.fn().mockResolvedValueOnce({ ok: true, value: [sharedPlace()] }).mockResolvedValue({ ok: true, value: [] });
    const backend = fakeBackend({ listPlaces });
    const user = userEvent.setup();
    render(<PlacesView language="en" backend={backend} signedIn onBack={() => {}} />);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    expect(await screen.findByText('Hassan kiosk')).toBeInTheDocument();
    const buttons = await screen.findAllByRole('button', { name: /block this person/i });
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]);
    await user.click(screen.getByRole('button', { name: /^block$/i }));
    expect(backend.blockAuthor).toHaveBeenCalledWith('place', 'p1');
    expect(await screen.findByText(/blocked\. you can undo this in your account/i)).toBeInTheDocument();
    expect(screen.queryByText('Hassan kiosk')).not.toBeInTheDocument();
    expect(listPlaces).toHaveBeenCalledTimes(2);
  });
});
