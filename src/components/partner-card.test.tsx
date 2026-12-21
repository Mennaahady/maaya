import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { privacy, terms } from '@/features/legal/content';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));
// These tests are about the partner listing, so the switch is on here. home-flow.test.tsx covers it off.
vi.mock('@/features/plus/monetization', () => ({ MONETIZATION: true }));

const served = (body: unknown, ok = true) => vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 404, json: async () => body });
const second = { id: 'second', name: 'Second Business', offer: { en: 'Something new.', ar: 'حاجة جديدة.' }, phone: '+20 10 00000000', website: 'https://example.com/', logo: { src: '/partners/second.svg', width: 200, height: 60 } };
// A made-up business: no real one is built into the app any more, so a listing comes from the website or from the last list read.
const shop = { id: 'tours-co', name: 'Tours Co', offer: { en: 'Private tours in Giza.', ar: 'جولات خاصة في الجيزة.' }, phone: '+20 10 12345678', website: 'https://example.com/', logo: { src: '/partners/tours-co.svg', width: 348, height: 94 } };
const asked = (fetcher: ReturnType<typeof served>) => fetcher.mock.calls.filter(call => String(call[0]).includes('partners/list.json')).length;

// Unless a test says otherwise the website cannot be read, so the last list read shows: the one business above.
beforeEach(() => { window.localStorage.setItem('maaya.partners.v1', JSON.stringify({ version: 1, partners: [shop] })); vi.stubGlobal('fetch', served(null, false)); });
afterEach(() => { vi.unstubAllGlobals(); window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

const card = () => screen.queryByRole('complementary', { name: /tours co/i });
const button = () => screen.getByRole('button', { name: copy.en.paidPartners });
/** Partners are reached from Explore. */
async function toPartners(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: copy.en.explore }));
  await user.click(button());
}
const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');

async function openPartners() {
  const user = userEvent.setup();
  render(<HomeScreen />);
  await toPartners(user);
  return user;
}

describe('The partner listing', () => {
  it('is reached from Explore, not from the top bar, and the listing is nowhere else', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(screen.queryByRole('button', { name: copy.en.partners })).not.toBeInTheDocument();
    expect(card()).toBeNull();
    for (const name of [copy.en.share, copy.en.explore, copy.en.journeys]) {
      await user.click(screen.getByRole('button', { name }));
      expect(card()).toBeNull();
    }
  });

  it('opens from Explore for everyone, whatever they said about themselves', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await toPartners(user);
    expect(card()).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: copy.en.partners })).toBeInTheDocument();
    for (const label of Object.values(copy.en.audienceLabels)) {
      await user.click(screen.getByRole('button', { name: copy.en.home }));
      await user.click(screen.getByRole('radio', { name: label }));
      await toPartners(user);
      expect(card()).toBeInTheDocument();
    }
  });

  it('keeps the top bar inside a narrow phone with the button in it', () => {
    const narrow = /@media \(max-width: 419px\) \{([\s\S]*?)\n\}/.exec(read('src/app/globals.css'))![1];
    expect(narrow).toMatch(/\.topbar \{[^}]*flex-wrap: wrap/);
  });

  // The user took both lines off on 5 December 2026: the one under the heading and the one on the card.
  it('has no line under its heading about what a listing is', async () => {
    await openPartners();
    const view = document.querySelector('.view.partners') as HTMLElement;
    expect(view).not.toHaveTextContent(/listed apart|not a recommendation/i);
    expect(view.querySelector('.lede')).toBeNull();
  });

  // The lines that explained a listing are gone, so the label has to say on its own that it is paid for.
  it('says it is a paid partner and what it offers, with no line about our friendship', async () => {
    await openPartners();
    const box = card()!;
    expect(within(box).getByText('Paid partner')).toHaveClass('paid-flag');
    expect(box).toHaveTextContent(/private tours/i);
    expect(box).not.toHaveTextContent(/friend of ours|we have not checked/i);
    // Nothing the business has not shown us is claimed for it.
    expect(box).not.toHaveTextContent(/licen[sc]ed|verified|official|recommended|best/i);
  });

  // A free trial listing must not wear the paid label: that would be untrue (docs/PARTNERS.md).
  it('flags a pilot listing as a pilot, never as paid, in both languages', async () => {
    vi.stubGlobal('fetch', served({ version: 1, partners: [shop, { ...second, pilot: true }] }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await toPartners(user);
    const trial = await screen.findByRole('complementary', { name: 'Second Business' });
    expect(within(trial).getByText('Pilot partner')).toHaveClass('paid-flag');
    expect(trial).not.toHaveTextContent(/paid/i);
    expect(within(card()!).getByText('Paid partner')).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');
    const arabic = await screen.findByRole('complementary', { name: 'Second Business' });
    expect(within(arabic).getByText('شريك تجريبي')).toBeInTheDocument();
    expect(arabic).not.toHaveTextContent('مدفوعة');
  });

  it('opens the business’s own website from its logo, apart from the app, and offers a call', async () => {
    await openPartners();
    const links = within(card()!).getAllByRole('link');
    expect(links.map(link => link.getAttribute('href'))).toEqual(['https://example.com/', 'tel:+201012345678']);
    expect(links[0]).toHaveAccessibleName('Tours Co');
    expect(within(card()!).getByRole('heading', { level: 3, name: /tours co/i })).toContainElement(links[0]);
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[0]).toHaveAttribute('rel', 'noreferrer');
    expect(links[1]).toHaveTextContent('+20 10 12345678');
  });

  it('shows the business’s own logo as its name, from a file inside the app', async () => {
    await openPartners();
    const logo = within(card()!).getByRole('img', { name: 'Tours Co' });
    expect(within(card()!).getAllByRole('link')[0]).toContainElement(logo);
    // A file of our own: opening the screen asks nothing of the business’s server.
    expect(logo).toHaveAttribute('src', '/partners/tours-co.svg');
    expect(logo).toHaveAttribute('width', '348');
    expect(logo).toHaveAttribute('height', '94');
    // The logo spells the name, so it is not typed beside it a second time.
    expect(within(card()!).getByRole('heading', { level: 3 })).toHaveTextContent('');
  });

  it('reads in Arabic, with the number left to right', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');
    await user.click(screen.getByRole('button', { name: copy.ar.explore }));
    await user.click(screen.getByRole('button', { name: copy.ar.paidPartners }));
    const box = card()!;
    expect(within(box).getByText('شراكة مدفوعة')).toHaveClass('paid-flag');
    expect(box).toHaveTextContent('جولات خاصة');
    expect(document.querySelector('.view.partners')).not.toHaveTextContent(/كريم صاحبنا|مافحصناش|مش ترشيح/);
    expect(within(box).getByText('+20 10 12345678')).toHaveAttribute('dir', 'ltr');
    // The logo stays on the Arabic side of the card with everything else.
    expect(within(box).getByRole('heading', { level: 3 })).not.toHaveAttribute('dir');
    expect(within(box).getByRole('img', { name: 'Tours Co' })).toBeInTheDocument();
  });

  it('asks the website for the list only once the screen is opened, and shows what it says', async () => {
    const fetcher = served({ version: 1, partners: [shop, second] });
    vi.stubGlobal('fetch', fetcher);
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(asked(fetcher)).toBe(0);
    await toPartners(user);
    const added = await screen.findByRole('complementary', { name: 'Second Business' });
    expect(added).toHaveTextContent('Something new.');
    expect(card()).toBeInTheDocument();
    expect(asked(fetcher)).toBe(1);
  });

  it('takes down a partner the website no longer lists, and says there are none', async () => {
    vi.stubGlobal('fetch', served({ version: 1, partners: [] }));
    await openPartners();
    expect(await screen.findByText(copy.en.partnersNone)).toBeInTheDocument();
    expect(card()).toBeNull();
  });

  it('shows the last list it read when the website cannot be reached', async () => {
    window.localStorage.setItem('maaya.partners.v1', JSON.stringify({ version: 1, partners: [second] }));
    await openPartners();
    expect(await screen.findByRole('complementary', { name: 'Second Business' })).toBeInTheDocument();
    expect(card()).toBeNull();
  });

  it('is owned up to in the policies and the store notes', () => {
    const textOf = (doc: typeof privacy) => doc.sections.flatMap(section => [...(section.paragraphs ?? []), ...(section.items ?? [])]).map(text => text.en).join('\n');
    expect(textOf(privacy)).toMatch(/marked “Paid partner”/);
    expect(textOf(privacy)).toMatch(/press its logo[\s\S]*its own website/i);
    expect(textOf(privacy)).toMatch(/no advertising networks or tracking tools/);
    expect(textOf(privacy)).toContain('Opening the Partners screen or the help screen asks our own website for the current list');
    expect(textOf(terms)).toMatch(/marked “Paid partner”[\s\S]*pays to be listed[\s\S]*not a recommendation/i);
    const listing = read('docs/STORE_LISTING.md');
    expect(listing).not.toContain('No adverts and no tracking');
    expect(listing).toMatch(/\| Contains ads \| Yes: the Paid partner listing behind the Partners button/);
    expect(listing).toMatch(/\| App Store age rating: Advertising \| Yes/);
    expect(listing).toContain('marked “Paid partner”');
    expect(listing).toContain('مكتوب عليه «شراكة مدفوعة»');
    const answers = read('docs/STORE_PRIVACY_ANSWERS.md');
    // A paid listing is advertising, so the notes may no longer say there is none. No ad network and no ad id still holds.
    expect(answers).not.toMatch(/^No advertising,/m);
    expect(answers).toContain('No advertising network');
    expect(answers).toMatch(/\| Advertising ID \| No/);
  });
});
