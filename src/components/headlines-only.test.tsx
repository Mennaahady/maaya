import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GuideIndex, GuidePage } from '@/components/guide-page';
import { getBackend } from '@/infrastructure/backend';
import { findGuide } from '@/knowledge/guides/guides';
import { fakeBackend } from '@/test/fake-backend';
import { accountCopy } from './account-copy';
import HomeScreen from './home-screen';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));
// The sign-up page comes first only inside the store apps; on the website a first visit opens the guides.
const where = vi.hoisted(() => ({ native: false }));
vi.mock('@/infrastructure/native/platform', async importOriginal => ({ ...(await importOriginal<typeof import('@/infrastructure/native/platform')>()), isNative: () => where.native }));

afterEach(() => { where.native = false; window.localStorage.clear(); window.history.replaceState(null, '', '/'); vi.mocked(getBackend).mockReturnValue(null); });

/** The founder's ask, 13 December 2026: headlines, not an essay under each one. */
function open(view: string) {
  window.localStorage.setItem('maaya.welcome.v1', 'seen');
  window.history.replaceState(null, '', `/#${view}`);
  vi.mocked(getBackend).mockReturnValue(fakeBackend());
  return render(<HomeScreen />);
}
const none = (container: HTMLElement, sentences: RegExp[]) => sentences.forEach(sentence => expect(container.textContent).not.toMatch(sentence));

describe('screens with headlines only', () => {
  it('asks a new visitor in the store app to join without explaining the account', async () => {
    where.native = true;
    vi.mocked(getBackend).mockReturnValue(fakeBackend());
    const { container } = render(<HomeScreen />);
    await screen.findByRole('heading', { name: accountCopy.en.joinTitle });
    none(container, [/an account lets you share/i, /it is the same button/i, /we keep your name/i]);
  });

  it('lets Explore be read by its headings', async () => {
    const { container } = open('explore');
    await screen.findByRole('button', { name: /^account$/i });
    none(container, [/nothing in this list is paid for/i, /shops on a map/i, /you will be able to mark/i, /may be out of date/i]);
  });

  it('goes straight to the story form', async () => {
    const { container } = open('share');
    await screen.findByRole('button', { name: /^account$/i });
    none(container, [/your experience can help someone/i, /your story is shown under it/i, /reads your story/i]);
  });

  it('goes straight to the map', async () => {
    const { container } = open('places');
    await screen.findByTestId('map');
    none(container, [/shops and more around you/i, /searches the area around the middle/i, /move the map first/i]);
  });

  it('asks a question without a paragraph above the box', async () => {
    const { container } = open('help');
    await screen.findByText('Ask Ma’aya');
    none(container, [/ask in your own words/i]);
  });

  it('opens a public guide without a paragraph about the government', () => {
    const page = render(<GuidePage procedure={findGuide('egypt-e-visa')!} now={new Date('2026-12-13T10:00:00Z')} />);
    expect(page.container).toHaveTextContent('not a government service');
    none(page.container, [/check there before you pay/i, /covers: tourists/i]);
    page.unmount();
    const index = render(<GuideIndex />);
    none(index.container, [/plain steps for egypt visas/i]);
  });
});
