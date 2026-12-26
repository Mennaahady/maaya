/** A guest keeps everything without an account; one optional invitation to share an experience, and a safe way back from sign-in. */
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { accountCopy } from './account-copy';
import { copy } from './home-copy';
import { inviteCopy } from './invite-copy';
import { shareCopy } from './share-copy';
import { findProcedure } from '@/knowledge/procedures/app-catalog';
import { JOURNEY_KEY } from '@/features/journey/storage';
import { INVITE_DISMISSED_KEY, resetInviteMemory } from '@/features/invite/share-invite';
import { RETURN_KEY, saveReturn } from '@/features/invite/return-target';
import { getBackend } from '@/infrastructure/backend';
import { fakeBackend } from '@/test/fake-backend';
import type { Backend, Session } from '@/infrastructure/backend/backend';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));

const t = inviteCopy.en;
const procedure = findProcedure('national-id-renew')!;
type Queue = Window & { vaq?: unknown[][]; va?: unknown };
const counted = () => ((window as Queue).vaq ?? []).filter(call => call[0] === 'pageview').map(call => (call[1] as { path: string }).path).filter(path => path.startsWith('/event/'));
const ann: Session = { userId: 'ann', email: 'ann@example.com' };

const seed = (done: number, checkIns: Record<string, unknown> = {}) => window.localStorage.setItem(JOURNEY_KEY, JSON.stringify({ procedureId: procedure.id, checked: procedure.steps.map((_, i) => i < done), checkIns }));
const at = '2026-12-20T10:00:00.000Z';

/** A backend whose session the test controls, like the real one: asking for it gives the current one, and a change is announced. */
function backendWith(initial: Session | null, over: Partial<Backend> = {}) {
  let session = initial;
  const listeners = new Set<(next: Session | null) => void>();
  const backend = fakeBackend({
    getSession: vi.fn(async () => session),
    onSessionChange: vi.fn(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }),
    ...over,
  });
  const signIn = (next: Session | null) => { session = next; listeners.forEach(listener => listener(next)); };
  vi.mocked(getBackend).mockReturnValue(backend);
  return { backend, signIn };
}

const open = async (hash = 'journeys') => {
  window.history.replaceState(null, '', `/#${hash}`);
  const user = userEvent.setup();
  render(<HomeScreen />);
  await screen.findByRole('heading', { level: 1 });
  return user;
};
const card = () => screen.queryByRole('region', { name: t.title });
/** The invitation's own button: the bottom bar has a tab with the same words that opens the story form directly. */
const accept = async () => within(await screen.findByRole('region', { name: t.title })).getByRole('button', { name: t.accept });

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_MAAYA_SHARE_INVITE', '1');
  window.localStorage.setItem('maaya.welcome.v1', 'seen');
  resetInviteMemory();
  delete (window as Queue).vaq; delete (window as Queue).va;
});
afterEach(() => { cleanup(); vi.unstubAllEnvs(); window.localStorage.clear(); window.sessionStorage.clear(); window.history.replaceState(null, '', '/'); vi.mocked(getBackend).mockReturnValue(null); });

describe('the invitation never gets in a guest’s way', () => {
  it('is not on the landing screen, and not on a checklist nobody has ticked', async () => {
    backendWith(null);
    await open('home');
    expect(card()).not.toBeInTheDocument();
    cleanup();
    seed(0);
    await open();
    expect(await screen.findByText(procedure.title.en)).toBeInTheDocument();
    expect(card()).not.toBeInTheDocument();
  });

  it('appears below the checklist after a guest’s own first tick, and ticking stays private', async () => {
    const { backend } = backendWith(null);
    seed(0);
    const user = await open();
    await screen.findByText(procedure.title.en);
    await user.click(screen.getAllByRole('checkbox')[0]);
    expect(await screen.findByRole('region', { name: t.title })).toBeInTheDocument();
    expect(backend.submitCheckIn).not.toHaveBeenCalled();
    expect(backend.submitStory).not.toHaveBeenCalled();
    expect(counted()).toEqual(['/event/step-ticked', '/event/invite-shown']);
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
  });

  it('is off when its own switch is off, and nothing else changes', async () => {
    vi.unstubAllEnvs();
    backendWith(null);
    seed(1);
    await open();
    await screen.findByText(procedure.title.en);
    expect(card()).not.toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
  });

  it('does not show to someone signed in, or where accounts are off', async () => {
    backendWith(ann);
    seed(1);
    await open();
    await screen.findByText(procedure.title.en);
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(card()).not.toBeInTheDocument();
    cleanup();
    vi.mocked(getBackend).mockReturnValue(null);
    await open();
    await screen.findByText(procedure.title.en);
    expect(card()).not.toBeInTheDocument();
  });

  it('"Maybe later" keeps it away through navigation and a reload, and the checklist keeps working', async () => {
    backendWith(null);
    seed(1);
    const user = await open();
    await user.click(await screen.findByRole('button', { name: t.later }));
    expect(card()).not.toBeInTheDocument();
    expect(window.localStorage.getItem(INVITE_DISMISSED_KEY)).not.toBeNull();
    await user.click(screen.getByRole('button', { name: copy.en.home }));
    await user.click(screen.getByRole('button', { name: copy.en.journeys }));
    expect(card()).not.toBeInTheDocument();
    cleanup();
    window.sessionStorage.clear(); resetInviteMemory();
    await open();
    await screen.findByText(procedure.title.en);
    expect(card()).not.toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
    expect(counted().filter(name => name === '/event/invite-dismissed')).toHaveLength(1);
  });
});

describe('from the invitation to the story form and back', () => {
  it('explains first, shows the account screen with the way back, and sends nothing on its own', async () => {
    const { backend } = backendWith(null);
    seed(1);
    const user = await open();
    await user.click(await accept());
    expect(backend.signInWithEmail).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: t.explainSignIn }));
    expect(await screen.findByRole('heading', { name: accountCopy.en.signInTitle })).toBeInTheDocument();
    expect(screen.getByText(t.accountNext)).toBeInTheDocument();
    expect(backend.signInWithEmail).not.toHaveBeenCalled();
    // Back to guide: the checklist, where it was, with its tick, and no new prompt.
    await user.click(screen.getByRole('button', { name: t.backToGuide }));
    expect(await screen.findByText(procedure.title.en)).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
    expect(card()).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(RETURN_KEY)).toBeNull();
  });

  it('after the email code, opens the story form for that service, sends nothing, and Cancel goes back to the checklist', async () => {
    const { backend, signIn } = backendWith(null, { verifyEmailCode: vi.fn() });
    vi.mocked(backend.verifyEmailCode).mockImplementation(async () => { signIn(ann); return { ok: true, value: undefined }; });
    seed(1, { [procedure.steps[0].id]: { stance: 'different', note: 'It took two visits', at } });
    const user = await open();
    await user.click(await accept());
    await user.click(screen.getByRole('button', { name: t.explainSignIn }));
    await user.type(await screen.findByLabelText(accountCopy.en.email), 'ann@example.com');
    await user.click(screen.getByRole('button', { name: accountCopy.en.sendLink }));
    await user.type(await screen.findByLabelText(accountCopy.en.codeLabel), '123456');
    await user.click(screen.getByRole('button', { name: accountCopy.en.codeSubmit }));
    // The story form, for the service being followed, with a clear note and a way out.
    expect(await screen.findByText(t.shareReady)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: new RegExp(shareCopy.en.aboutLabel) })).toHaveValue(procedure.id);
    await new Promise(resolve => setTimeout(resolve, 1300));
    expect(backend.submitStory).not.toHaveBeenCalled();
    // The check-in written as a guest was not sent by signing in.
    expect(backend.submitCheckIn).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(RETURN_KEY)).toBeNull();
    await user.click(screen.getByRole('button', { name: t.shareCancel }));
    expect(await screen.findByText(procedure.title.en)).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
    expect(counted()).toEqual(expect.arrayContaining(['/event/invite-shown', '/event/invite-opened', '/event/sign-in-started', '/event/sign-in-done']));
    expect(counted()).not.toContain('/event/story-sent');
  });

  it('finds its way back after the page reloads in sign-in, once, and not from a stale or tampered note', async () => {
    const { backend } = backendWith(ann);
    seed(1);
    saveReturn(window.sessionStorage, { back: 'journeys', share: { procedureId: procedure.id } }, Date.now());
    await open('home');
    expect(await screen.findByText(t.shareReady)).toBeInTheDocument();
    expect(window.sessionStorage.getItem(RETURN_KEY)).toBeNull();
    expect(backend.submitStory).not.toHaveBeenCalled();
    cleanup();
    // Old, or not one of ours: ignored.
    saveReturn(window.sessionStorage, { back: 'journeys', share: { procedureId: procedure.id } }, Date.now() - 31 * 60_000);
    await open('home');
    await screen.findByRole('heading', { level: 1 });
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(screen.queryByText(t.shareReady)).not.toBeInTheDocument();
    cleanup();
    window.sessionStorage.setItem(RETURN_KEY, JSON.stringify({ back: 'https://example.com/', at: Date.now() }));
    await open('home');
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(window.location.hash).toBe('#home');
    expect(screen.getByRole('heading', { name: copy.en.title })).toBeInTheDocument();
  });

  it('keeps the existing path working: a guest at the review step signs in and comes back to it', async () => {
    const { signIn } = backendWith(null);
    const user = await open('share');
    await screen.findByRole('heading', { level: 1 });
    // The story form is reachable without an account; sign-in is asked for only at the end.
    expect(screen.getByLabelText(new RegExp(shareCopy.en.goal.label))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    await screen.findByRole('heading', { name: accountCopy.en.signInTitle });
    signIn(ann);
    expect(await screen.findByRole('heading', { name: accountCopy.en.title })).toBeInTheDocument();
  });
});

describe('check-ins written as a guest', () => {
  const guest = { stance: 'different', note: 'The queue was long', at };
  const stepId = procedure.steps[0].id;

  it('are not sent by signing in, and wait for the person to choose', async () => {
    const { backend, signIn } = backendWith(null);
    seed(1, { [stepId]: guest });
    const user = await open();
    await screen.findByText(procedure.title.en);
    signIn(ann);
    const send = await screen.findByRole('button', { name: t.draftSend });
    expect(screen.getByText(t.draftNote)).toBeInTheDocument();
    await new Promise(resolve => setTimeout(resolve, 1400));
    expect(backend.submitCheckIn).not.toHaveBeenCalled();
    await user.click(send);
    await waitFor(() => expect(backend.submitCheckIn).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(backend.submitCheckIn).toHaveBeenCalledWith({ procedureId: procedure.id, stepId, stance: 'different', note: 'The queue was long', cost: null });
    expect(screen.queryByRole('button', { name: t.draftSend })).not.toBeInTheDocument();
  });

  it('are not sent as a different account after an account switch', async () => {
    const { backend, signIn } = backendWith(ann);
    seed(1, { [stepId]: { ...guest, by: 'ann' } });
    await open();
    await screen.findByText(procedure.title.en);
    await waitFor(() => expect(backend.submitCheckIn).toHaveBeenCalledTimes(1), { timeout: 3000 });
    signIn({ userId: 'bob', email: 'bob@example.com' });
    expect(await screen.findByRole('button', { name: t.draftSend })).toBeInTheDocument();
    await new Promise(resolve => setTimeout(resolve, 1400));
    expect(backend.submitCheckIn).toHaveBeenCalledTimes(1);
  });

  it('keep syncing when written while signed in', async () => {
    const { backend } = backendWith(ann);
    seed(1);
    const user = await open();
    await screen.findByText(procedure.title.en);
    const group = await screen.findByRole('group', { name: copy.en.checkinTitle });
    await user.click(within(group).getByRole('button', { name: copy.en.checkinSame }));
    await waitFor(() => expect(backend.submitCheckIn).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(backend.submitCheckIn).toHaveBeenCalledWith(expect.objectContaining({ stance: 'same', procedureId: procedure.id }));
    const stored = JSON.parse(window.localStorage.getItem(JOURNEY_KEY)!);
    expect(stored.checkIns[stepId].by).toBe('ann');
  });
});
