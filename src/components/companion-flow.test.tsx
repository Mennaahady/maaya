/** What Ma'aya remembers: next step on Home, forgetting, other accounts, and what reaches the AI. */
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { memoryCopy } from './memory-copy';
import { findProcedure } from '@/knowledge/procedures/app-catalog';
import { COLLECTION_KEY, loadCollection, saveCollection, startJourney, updateActive } from '@/features/journey/collection';
import { JOURNEY_KEY } from '@/features/journey/storage';
import { EXPIRY_KEY, EMPTY_EXPIRY, upsertItem } from '@/features/reminders/expiry';
import { PROGRESS_SHARE_KEY } from '@/features/consent/progress-share';
import { AI_CONSENT_KEY, giveAiConsent } from '@/features/consent/ai-consent';
import { getBackend } from '@/infrastructure/backend';
import { fakeBackend } from '@/test/fake-backend';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));

const t = memoryCopy.en;
const passport = findProcedure('passport-new')!;
const renew = findProcedure('national-id-renew')!;
const plan = (procedure: typeof passport) => procedure.steps.map(step => ({ ref: step.id, status: 'required' as const }));
function save(procedure: typeof passport, done: string[], owner: string | null = null) {
  const before = loadCollection(window.localStorage, findProcedure, new Date());
  const next = updateActive(startJourney(before, procedure.id, plan(procedure), findProcedure, new Date(), owner), journey => ({ ...journey, done }));
  saveCollection(window.localStorage, next, findProcedure, owner);
}
const open = async (hash = '') => {
  window.history.replaceState(null, '', hash ? `/#${hash}` : '/');
  const user = userEvent.setup();
  render(<HomeScreen />);
  await screen.findByRole('heading', { level: 1 });
  return user;
};
const memory = () => screen.getByText(t.title).closest('details')!;

beforeEach(() => { vi.stubEnv('NEXT_PUBLIC_MAAYA_COMPANION_MEMORY', '1'); window.localStorage.setItem('maaya.welcome.v1', 'seen'); });
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.mocked(getBackend).mockReturnValue(null); window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

describe('the next step on Home', () => {
  it('gives a returning guest the next step, with no model and no account', async () => {
    const network = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', network);
    save(passport, ['id-card']);
    await open();
    const card = screen.getByRole('region', { name: t.nextTitle });
    expect(within(card).getByText(new RegExp(passport.steps[1].text.en.slice(0, 30)))).toBeInTheDocument();
    expect(network.mock.calls.filter(([url]) => String(url).includes('/api/agent'))).toHaveLength(0);
  });

  it('asks which one when there are two', async () => {
    save(passport, []);
    save(renew, []);
    await open();
    const card = screen.getByRole('region', { name: t.nextTitle });
    expect(within(card).getByText(t.which)).toBeInTheDocument();
    expect(within(card).getAllByRole('button')).toHaveLength(2);
  });
});

describe('forgetting', () => {
  it('forgets one checklist with its reminders, and it stays gone after a restart', async () => {
    save(passport, ['id-card']);
    const id = loadCollection(window.localStorage, findProcedure, new Date()).journeys[0].id;
    window.localStorage.setItem(EXPIRY_KEY, JSON.stringify(upsertItem(EMPTY_EXPIRY, { category: 'passport', date: '2030-01-01', time: '09:00', leads: [1], journeyId: id })));
    vi.stubEnv('NEXT_PUBLIC_MAAYA_EXPIRY_REMINDERS', '1');
    const user = await open('journeys');
    await user.click(within(memory()).getByText(t.title));
    const [forgetChecklist] = within(memory()).getAllByRole('button', { name: t.forget });
    await user.click(forgetChecklist);
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(1);
    await user.click(within(memory()).getAllByRole('button', { name: t.forget })[0]);
    cleanup();
    await open('journeys');
    expect(window.localStorage.getItem(JOURNEY_KEY)).toBeNull();
    expect(loadCollection(window.localStorage, findProcedure, new Date()).journeys).toEqual([]);
    expect(JSON.parse(window.localStorage.getItem(EXPIRY_KEY)!).items).toEqual([]);
  });

  it('forgets everything, the AI agreement included', async () => {
    save(passport, ['id-card']);
    giveAiConsent(window.localStorage);
    window.localStorage.setItem(PROGRESS_SHARE_KEY, 'yes');
    const user = await open('journeys');
    await user.click(within(memory()).getByText(t.title));
    await user.click(within(memory()).getByRole('button', { name: t.clear }));
    await user.click(within(memory()).getByRole('button', { name: t.clear }));
    for (const key of [COLLECTION_KEY, JOURNEY_KEY, AI_CONSENT_KEY, PROGRESS_SHARE_KEY]) expect(window.localStorage.getItem(key)).toBeNull();
  });
});

describe('a shared device', () => {
  it('never shows one account’s checklist to another or to a guest, and does not attach a guest’s by itself', async () => {
    save(renew, []);
    save(passport, ['id-card'], 'account-a');
    const backend = fakeBackend();
    vi.mocked(backend.getSession).mockResolvedValue({ userId: 'account-b', email: null });
    vi.mocked(getBackend).mockReturnValue(backend);
    const user = await open('journeys');
    await user.click(within(memory()).getByText(t.title));
    expect(within(memory()).queryByText(passport.title.en)).not.toBeInTheDocument();
    expect(within(memory()).getByText(renew.title.en)).toBeInTheDocument();
    const stored = loadCollection(window.localStorage, findProcedure, new Date());
    expect(stored.journeys.map(journey => journey.owner)).toEqual([null, 'account-a']);
    await user.click(within(memory()).getByRole('button', { name: t.claim }));
    expect(loadCollection(window.localStorage, findProcedure, new Date()).journeys[0].owner).toBe('account-b');
  });
});

describe('what goes to the AI', () => {
  const ask = async (share: boolean) => {
    save(passport, ['id-card']);
    giveAiConsent(window.localStorage);
    if (share) window.localStorage.setItem(PROGRESS_SHARE_KEY, 'yes');
    window.localStorage.setItem(EXPIRY_KEY, JSON.stringify(upsertItem(EMPTY_EXPIRY, { category: 'passport', date: '2031-05-17', time: '09:00', leads: [1] })));
    const network = vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
    vi.stubGlobal('fetch', network);
    const user = await open('help');
    const box = document.getElementById('agent-question') as HTMLTextAreaElement;
    await user.type(box, 'What do I do next?');
    await user.click(box.closest('form')!.querySelector<HTMLButtonElement>('button[type="submit"]')!);
    await waitFor(() => expect(network.mock.calls.some(([url]) => String(url).includes('/api/agent'))).toBe(true));
    return network.mock.calls.filter(([url]) => String(url).includes('/api/agent')).map(([, init]) => JSON.parse((init as { body: string }).body));
  };

  it('sends nothing that was saved without the separate yes', async () => {
    const [body] = await ask(false);
    expect(body.progress).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/passport-new|id-card|2031/);
  });

  it('sends only the service and ticked step ids with it', async () => {
    const [body] = await ask(true);
    expect(body.progress).toEqual({ procedureId: 'passport-new', done: ['id-card'] });
    expect(JSON.stringify(body)).not.toContain('2031');
  });
});
