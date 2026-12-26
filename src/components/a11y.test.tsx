import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { deleteAccount, privacy, support, terms } from '@/features/legal/content';
import { expectNoViolations } from '@/test/a11y';
import { fakeBackend, signedInSession } from '@/test/fake-backend';
import { LegalPage } from './legal-page';
import { ModerationPanel } from './moderation-panel';
import HomeScreen from './home-screen';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
// Leaflet needs a real browser layout, so the map is a stand-in. Everything around it is checked.
vi.mock('./places-map', () => ({ default: () => <div role="application" aria-label="Map of places" /> }));

// These are about the app itself, so the visitor has already passed the sign-up page (welcome.test.tsx).
beforeEach(() => window.localStorage.setItem('maaya.welcome.v1', 'seen'));
afterEach(() => { window.localStorage.clear(); vi.mocked(getBackend).mockReturnValue(null); vi.unstubAllGlobals(); });

const click = (name: RegExp | string, index = 0) => screen.getAllByRole('button', { name })[index];

describe('accessibility: no automatic violations on any screen', () => {
  it('home, in English and in Arabic', async () => {
    const { container } = render(<HomeScreen />);
    await expectNoViolations(container);
    await userEvent.setup().selectOptions(screen.getByLabelText(/language/i), 'ar');
    expect(document.documentElement.dir).toBe('rtl');
    await expectNoViolations(container);
  });

  it('the audience choice with one chosen', async () => {
    const user = userEvent.setup();
    const { container } = render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i am visiting/i }));
    await expectNoViolations(container);
  });

  it('get help: the question, the answer with sources, and the AI box asking permission', async () => {
    const user = userEvent.setup();
    const { container } = render(<HomeScreen />);
    await user.click(click(/get help/i));
    await expectNoViolations(container);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    await expectNoViolations(container);
  });

  it('share: closed while there are no accounts', async () => {
    const user = userEvent.setup();
    const { container } = render(<HomeScreen />);
    await user.click(click(/share my experience/i));
    await expectNoViolations(container);
  });

  it('share: the form, then the review', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend());
    const user = userEvent.setup();
    const { container } = render(<HomeScreen />);
    await user.click(click(/share my experience/i));
    await expectNoViolations(container);
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    await expectNoViolations(container);
  });

  it('explore and my journeys, empty and with a saved journey', async () => {
    const user = userEvent.setup();
    const { container } = render(<HomeScreen />);
    await user.click(click(/explore experiences/i));
    await expectNoViolations(container);
    await user.click(click(/my journeys/i));
    await expectNoViolations(container);
    await user.click(click(/get help/i));
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    await user.click(screen.getByRole('button', { name: /my journeys \+/i }));
    await user.click(click(/my journeys/i));
    await user.click(screen.getAllByRole('checkbox')[0]);
    await expectNoViolations(container);
  });

  it('places, before and after a search, with ratings and shared places', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ elements: [{ type: 'node', id: 1, lat: 30.045, lon: 31.236, tags: { shop: 'supermarket', name: 'Carrefour' } }] }) }));
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedInSession) }));
    const { container } = render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /explore experiences/i }));
    await user.click(screen.getByRole('button', { name: /open map/i }));
    await expectNoViolations(container);
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    await screen.findAllByRole('listitem');
    await user.click(screen.getAllByRole('button', { name: /rate this place/i })[0]);
    await expectNoViolations(container);
  });

  it('the account screen, signed out and signed in with the delete step open', async () => {
    const user = userEvent.setup();
    vi.mocked(getBackend).mockReturnValue(fakeBackend());
    const first = render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    await expectNoViolations(first.container);
    first.unmount();
    // The signed-out screen is a page of its own at #account, with no person icon. Start the second visit at home.
    window.history.replaceState(null, '', '/');

    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedInSession) }));
    const second = render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    await user.click(await screen.findByRole('button', { name: /delete my account…/i }));
    await expectNoViolations(second.container);
  });

  it('the legal pages', async () => {
    for (const doc of [privacy, terms, support, deleteAccount]) {
      const { container, unmount } = render(<LegalPage doc={doc} config={{ operator: 'Test Operator', supportEmail: 'help@example.com' }} />);
      await expectNoViolations(container);
      unmount();
    }
  });

  it('the moderator page', async () => {
    const backend = fakeBackend({
      getSession: vi.fn().mockResolvedValue(signedInSession),
      isModerator: vi.fn().mockResolvedValue({ ok: true, value: true }),
      listHeldStories: vi.fn().mockResolvedValue({ ok: true, value: [{ id: 's1', procedureId: null, goal: 'Goal', institution: 'Inst', area: 'Area', month: '2026-11', steps: 'Steps', requirements: '', unexpected: '', outcome: 'done', advice: '', cost: null, firstName: null, createdAt: '2026-12-01T10:00:00Z', status: 'held', displayChoice: 'anonymous' }] }),
      listBanned: vi.fn().mockResolvedValue({ ok: true, value: [{ accountId: 'abcdef12-0000-4000-8000-000000000001', reason: 'spam', bannedAt: '2026-12-02T10:00:00Z' }] }),
    });
    const { container } = render(<ModerationPanel backend={backend} />);
    await screen.findByText(/stories waiting \(1\)/i);
    await expectNoViolations(container);
  });
});

describe('the accessibility check itself', () => {
  it('does catch a real problem, so a clean result means something', async () => {
    // Deliberately bad markup: the check must catch it.
    /* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
    const { container } = render(<div><img src="x.png" /><button /><input type="text" /></div>);
    /* eslint-enable @next/next/no-img-element, jsx-a11y/alt-text */
    let message = 'did not throw';
    try { await expectNoViolations(container); } catch (error) { message = String((error as Error).message); }
    expect(message).toMatch(/image-alt|button-name|label/);
  });
});

