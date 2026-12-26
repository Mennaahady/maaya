/** One question, from Home to Ask: typed once, sent once, only after agreement, and still there on the way back. */
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { giveAiConsent } from '@/features/consent/ai-consent';
import { fakeBackend } from '@/test/fake-backend';
import { accountCopy } from './account-copy';
import { agentCopy } from './agent-copy';
import { copy } from './home-copy';
import HomeScreen from './home-screen';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
// The switch for everything that asks for money, off in the app for now. A test that needs it on says so.
const sale = vi.hoisted(() => ({ on: false }));
vi.mock('@/features/plus/monetization', () => ({ get MONETIZATION() { return sale.on; } }));
afterEach(() => { sale.on = false; where.native = false; });
// The sign-up page comes first only inside the store apps; on the website a first visit opens the guides.
const where = vi.hoisted(() => ({ native: false }));
vi.mock('@/infrastructure/native/platform', async importOriginal => ({ ...(await importOriginal<typeof import('@/infrastructure/native/platform')>()), isNative: () => where.native }));

const QUESTION = 'How do I renew my residency?';
const stub = () => {
  const mock = vi.fn<(url: string, init?: RequestInit) => Promise<unknown>>(async url => ({ ok: true, status: 200, json: async () => (url.includes('/api/agent') ? { kind: 'not-covered' } : {}) }));
  vi.stubGlobal('fetch', mock);
  return mock;
};
const sent = (mock: ReturnType<typeof stub>) => mock.mock.calls.filter(call => String(call[0]).includes('/api/agent'));
const homeBox = () => screen.getByLabelText(copy.en.ask) as HTMLTextAreaElement;
const askBox = () => screen.getByLabelText(agentCopy.en.label) as HTMLTextAreaElement;
const nav = () => screen.getByRole('navigation', { name: copy.en.navLabel });
const tab = (name: string) => within(nav()).getByRole('button', { name: new RegExp(`^${name}`) });
const find = () => screen.getByRole('button', { name: copy.en.go });

beforeEach(() => window.localStorage.setItem('maaya.welcome.v1', 'seen'));
afterEach(() => { vi.unstubAllGlobals(); window.localStorage.clear(); window.history.replaceState(null, '', '/'); vi.mocked(getBackend).mockReturnValue(null); });

describe('one question, from Home to Ask', () => {
  it('arrives editable, is not sent before agreement, and is sent once after it', async () => {
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(homeBox(), QUESTION);
    await user.click(find());
    expect(screen.getByRole('heading', { level: 1, name: copy.en.askTitle })).toBeInTheDocument();
    expect(askBox()).toHaveValue(QUESTION);
    expect(sent(mock)).toHaveLength(0);
    await user.click(screen.getByRole('checkbox', { name: new RegExp(agentCopy.en.consentLabel.slice(0, 20)) }));
    await user.click(screen.getByRole('button', { name: agentCopy.en.ask }));
    await waitFor(() => expect(sent(mock)).toHaveLength(1));
    expect(JSON.parse(String(sent(mock)[0][1]?.body)).question).toBe(QUESTION);
    expect(window.location.href).not.toContain('renew');
    expect(JSON.stringify(window.localStorage)).not.toContain('renew');
  });

  it('keeps the draft and the answer when the person leaves and comes back, and sends nothing again', async () => {
    giveAiConsent(window.localStorage);
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(homeBox(), QUESTION);
    await user.click(find());
    await waitFor(() => expect(sent(mock)).toHaveLength(1));
    expect(await screen.findByText(new RegExp(agentCopy.en.notCovered.slice(0, 25)))).toBeInTheDocument();
    await user.click(tab(copy.en.home));
    expect(homeBox()).toHaveValue(QUESTION);
    await user.click(tab(copy.en.navAsk));
    expect(askBox()).toHaveValue(QUESTION);
    expect(screen.getByText(new RegExp(agentCopy.en.notCovered.slice(0, 25)))).toBeInTheDocument();
    await act(async () => {});
    expect(sent(mock)).toHaveLength(1);
  });

  it('does not send a draft because a tab was tapped', async () => {
    giveAiConsent(window.localStorage);
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(homeBox(), QUESTION);
    await user.click(tab(copy.en.navAsk));
    expect(askBox()).toHaveValue(QUESTION);
    await act(async () => {});
    expect(sent(mock)).toHaveLength(0);
  });

  it('carries what is changed on Ask back to Home', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(tab(copy.en.navAsk));
    await user.type(askBox(), 'My meter');
    await user.click(tab(copy.en.home));
    expect(homeBox()).toHaveValue('My meter');
  });

  it('fills the box with an example, to be edited, and opens nothing', async () => {
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    const first = within(screen.getByRole('group', { name: copy.en.ideas })).getAllByRole('button')[0];
    await user.click(first);
    expect(homeBox()).toHaveValue(first.textContent!);
    expect(homeBox()).toHaveFocus();
    expect(screen.getByRole('heading', { level: 1, name: copy.en.title })).toBeInTheDocument();
    expect(sent(mock)).toHaveLength(0);
  });

  it('still opens a single clear service with no AI, and offers to ask about it with the same words', async () => {
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(homeBox(), 'Get an international driving permit');
    await user.click(find());
    expect(screen.getByRole('heading', { level: 1, name: copy.en.resultTitle })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: copy.en.askAbout }));
    expect(askBox()).toHaveValue('Get an international driving permit');
    expect(sent(mock)).toHaveLength(0);
  });
});

describe('a guest', () => {
  it('is offered the way in without an account before any sign-in form, in both languages', async () => {
    where.native = true;
    window.localStorage.clear();
    vi.mocked(getBackend).mockReturnValue(fakeBackend());
    render(<HomeScreen />);
    const guest = await screen.findByRole('button', { name: accountCopy.en.skip });
    expect(accountCopy.en.skip).toBe('Continue as guest');
    expect(accountCopy.ar.skip).toBe('كمّل من غير حساب');
    const signIn = screen.getByRole('heading', { name: accountCopy.en.signInTitle });
    expect(guest.compareDocumentPosition(signIn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText(accountCopy.en.signInWhy)).toBeInTheDocument();
  });

  it('finds the art on Explore, not on Home, and no Paid partners while nothing is sold', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(screen.queryByRole('button', { name: copy.en.egyptianArt })).not.toBeInTheDocument();
    await user.click(tab(copy.en.navExplore));
    expect(screen.getByRole('button', { name: copy.en.egyptianArt })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: copy.en.paidPartners })).not.toBeInTheDocument();
  });

  it('with the sale on, finds the paid partners on Explore, not on Home', async () => {
    sale.on = true;
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(screen.queryByRole('button', { name: copy.en.egyptianArt })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: copy.en.paidPartners })).not.toBeInTheDocument();
    await user.click(tab(copy.en.navExplore));
    expect(screen.getByRole('button', { name: copy.en.egyptianArt })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: copy.en.paidPartners }));
    expect(window.location.hash).toBe('#partners');
  });
});
