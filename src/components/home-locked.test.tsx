/** The website with the lock on: its screens read the preview catalog, as the build swaps it in. */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { giveAiConsent } from '@/features/consent/ai-consent';
import { JOURNEY_KEY } from '@/features/journey/storage';
import { procedureShareText } from '@/infrastructure/native/share';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { previewProcedure } from '@/knowledge/procedures/preview';
import { fakeBackend, signedInSession } from '@/test/fake-backend';
import HomeScreen from './home-screen';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('@/knowledge/procedures/app-catalog', () => import('@/knowledge/procedures/app-catalog.preview'));

const residence = findProcedure('residence-apply')!;
const metro = findProcedure('metro-tickets')!;
const signedIn = () => vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedInSession), accessToken: vi.fn().mockResolvedValue('tok') }));
/** The steps route answers with this; every other address has nothing. */
const server = (status: number, body: unknown = {}) => vi.stubGlobal('fetch', vi.fn(async (url: string | URL) => (String(url).includes('/api/steps') ? Response.json(body, { status }) : Response.json({}, { status: 404 }))));
const openService = (id: string) => window.history.pushState({}, '', `/?scan=guide&open=${id}`);
const lockMessage = /come with Plus/;
const shownSteps = () => [...document.querySelectorAll('section.source ol li')].map(item => item.textContent);

beforeEach(() => { window.localStorage.setItem('maaya.welcome.v1', 'seen'); server(403); });
afterEach(() => { vi.useRealTimers(); window.localStorage.clear(); window.history.pushState({}, '', '/'); vi.unstubAllGlobals(); vi.mocked(getBackend).mockReturnValue(null); });

describe('the locked website', () => {
  it('shows the first step, then says the rest comes with Plus', async () => {
    openService('residence-apply');
    render(<HomeScreen />);
    expect(shownSteps()).toEqual([residence.steps[0].text.en]);
    expect(screen.getByText(`The other ${residence.steps.length - 1} steps come with Plus: EGP 60 a month.`)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(residence.steps[1].text.en);
  });

  it('never says there are no fees when the fees are only locked', () => {
    openService('metro-tickets');
    render(<HomeScreen />);
    expect(screen.queryByText(/we have no fee/i)).not.toBeInTheDocument();
    expect(document.querySelector('.fees')).toBeNull();
    expect(screen.getByText(`The other ${metro.steps.length - 1} steps and the fees come with Plus: EGP 60 a month.`)).toBeInTheDocument();
  });

  it('keeps the emergency numbers whole', () => {
    openService('help-numbers');
    render(<HomeScreen />);
    expect(shownSteps()).toHaveLength(findProcedure('help-numbers')!.steps.length);
    expect(screen.queryByText(lockMessage)).not.toBeInTheDocument();
  });

  it('shows a member every step and fee', async () => {
    signedIn();
    server(200, { procedure: metro });
    openService('metro-tickets');
    render(<HomeScreen />);
    await waitFor(() => expect(shownSteps()).toHaveLength(metro.steps.length));
    expect(document.querySelectorAll('.fees li')).toHaveLength(metro.fees.length);
    expect(screen.queryByText(lockMessage)).not.toBeInTheDocument();
  });

  it('asks a member whose steps did not load to try again, with no sales message', async () => {
    signedIn();
    server(503);
    openService('residence-apply');
    render(<HomeScreen />);
    expect(await screen.findByText('Could not load your steps. Try again.')).toBeInTheDocument();
    expect(screen.queryByText(lockMessage)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('keeps a saved journey and its ticks, with the locked steps left out of the list', async () => {
    const checked = residence.steps.map((_, index) => index < 2);
    window.localStorage.setItem(JOURNEY_KEY, JSON.stringify({ procedureId: residence.id, checked, checkIns: {} }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    expect(document.querySelectorAll('.journeys input.stop-dot')).toHaveLength(1);
    expect(screen.getByText(lockMessage)).toBeInTheDocument();
    expect(document.querySelectorAll('.journeys .checkin')).toHaveLength(1);
    expect(JSON.parse(window.localStorage.getItem(JOURNEY_KEY)!).checked).toEqual(checked);
  });

  it('shows nobody’s reported costs for a locked step, even when enough people reported one', async () => {
    // Five reports would be enough to show a range, so only the lock keeps this step out of the list.
    const costs = ['a', 'b', 'c', 'd', 'e'].map((id, index) => ({ accountId: id, amountEgp: 40 + index * 10, at: new Date().toISOString(), institution: 'unspecified', area: 'unspecified' }));
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ listPublicCheckIns: vi.fn().mockResolvedValue({ ok: true, value: { [residence.steps[1].id]: { observations: [], costs } } }) }));
    openService('residence-apply');
    render(<HomeScreen />);
    await screen.findByText(/no stories yet/i);
    expect(document.querySelector('.people-steps')).toBeNull();
    expect(screen.queryByText(/people paid/i)).toBeNull();
  });

  it('shares only the step a visitor can see', () => {
    const text = procedureShareText(previewProcedure(residence), 'en');
    expect(text.match(/^\d+\. /gm)).toHaveLength(1);
    expect(text).not.toMatch(/^\d+\. $/m);
  });
});

describe('what the lock promises', () => {
  it('does not sell steps that are overdue for review, on a saved journey', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-03-01T10:00:00Z'));
    window.localStorage.setItem(JOURNEY_KEY, JSON.stringify({ procedureId: residence.id, checked: residence.steps.map(() => false), checkIns: {} }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    expect(screen.getByText(/overdue for review/)).toBeInTheDocument();
    expect(screen.queryByText(lockMessage)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /plus/i })).not.toBeInTheDocument();
  });
});

describe('a follow-up typed before buying Plus', () => {
  const waiting = () => window.localStorage.setItem('maaya.follow-up.v1', JSON.stringify({ question: 'I overstayed, now what?', at: Date.now() }));
  const asked = () => vi.mocked(fetch).mock.calls.filter(call => String(call[0]).includes('/api/agent'));

  it('is sent once Plus has started', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedInSession), accessToken: vi.fn().mockResolvedValue('tok'), plusUntil: vi.fn().mockResolvedValue({ ok: true, value: '2027-01-13T00:00:00Z' }) }));
    server(403);
    giveAiConsent(window.localStorage);
    waiting();
    render(<HomeScreen />);
    // The whole home screen loads first, which on a busy machine takes longer than the usual second.
    await waitFor(() => expect(asked()).toHaveLength(1), { timeout: 5000 });
    expect(JSON.parse(String((asked()[0] as unknown[] as [string, RequestInit])[1].body)).question).toBe('I overstayed, now what?');
    expect(window.localStorage.getItem('maaya.follow-up.v1')).toBeNull();
  });

  it('waits while there is no Plus', async () => {
    const plusUntil = vi.fn().mockResolvedValue({ ok: true, value: null });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedInSession), accessToken: vi.fn().mockResolvedValue('tok'), plusUntil }));
    giveAiConsent(window.localStorage);
    waiting();
    render(<HomeScreen />);
    await waitFor(() => expect(plusUntil).toHaveBeenCalled());
    expect(asked()).toHaveLength(0);
    expect(window.localStorage.getItem('maaya.follow-up.v1')).toContain('overstayed');
  });
});
