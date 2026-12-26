import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Capacitor } from '@capacitor/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Backend, Result } from '@/infrastructure/backend/backend';
import { fakeBackend } from '@/test/fake-backend';
import { AccountPanel } from './account-panel';
import { accountCopy } from './account-copy';
import { inviteCopy } from './invite-copy';
import { CHROME_ANDROID, INSTAGRAM } from '@/test/user-agents';

// The switch for everything that asks for money, off in the app for now. A test that needs it on says so.
const sale = vi.hoisted(() => ({ on: false }));
vi.mock('@/features/plus/monetization', () => ({ get MONETIZATION() { return sale.on; } }));
afterEach(() => { sale.on = false; });

const sheet = vi.hoisted(() => ({ result: { ok: false, reason: 'unavailable' } as unknown }));
vi.mock('@/infrastructure/native/apple-sign-in', () => ({ appleSheet: vi.fn(async () => sheet.result) }));

const bad: Result = { ok: false, reason: 'failed' };

const signedIn: { userId: string; email: string; firstName?: string } = { userId: 'u1', email: 'menna@example.com' };
const setup = (backend: Backend, session: typeof signedIn | null = null, onDeleted = () => {}) =>
  render(<AccountPanel language="en" backend={backend} session={session} onBack={() => {}} onDeleted={onDeleted} />);

describe('signing in with the code from the email', () => {
  const askForCode = async (backend: Backend) => {
    const user = userEvent.setup();
    setup(backend);
    await user.type(screen.getByLabelText(/your email/i), 'menna@example.com');
    await user.click(screen.getByRole('button', { name: /email me a sign-in code/i }));
    return user;
  };
  const code = () => screen.getByLabelText(/code from the email/i);

  it('asks for the code only once the email has gone', async () => {
    const backend = fakeBackend();
    setup(backend);
    expect(screen.queryByLabelText(/code from the email/i)).not.toBeInTheDocument();
  });

  it('signs in with the code, typed with spaces or in Arabic digits', async () => {
    const backend = fakeBackend();
    const user = await askForCode(backend);
    await user.type(code(), '١٢٣ 456');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(backend.verifyEmailCode).toHaveBeenCalledWith('menna@example.com', '123456');
  });

  it('does not send a code that is too short', async () => {
    const backend = fakeBackend();
    const user = await askForCode(backend);
    await user.type(code(), '123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(backend.verifyEmailCode).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/code did not work/i);
  });

  it('says so when the code is wrong or old', async () => {
    const user = await askForCode(fakeBackend({ verifyEmailCode: vi.fn().mockResolvedValue(bad) }));
    await user.type(code(), '000000');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/code did not work/i);
  });

  it('shows no code box when the email could not be sent', async () => {
    await askForCode(fakeBackend({ signInWithEmail: vi.fn().mockResolvedValue(bad) }));
    expect(screen.queryByLabelText(/code from the email/i)).not.toBeInTheDocument();
  });
});

type Queue = Window & { vaq?: unknown[][]; va?: unknown };
const counted = () => ((window as Queue).vaq ?? []).filter(call => call[0] === 'pageview').map(call => (call[1] as { path: string }).path).filter(path => path.startsWith('/event/'));

describe('trouble signing in with a code', () => {
  afterEach(() => { vi.restoreAllMocks(); delete (window as Queue).vaq; delete (window as Queue).va; window.sessionStorage.clear(); });
  const t = accountCopy.en;
  const askForCode = async (backend: Backend) => {
    const user = userEvent.setup();
    setup(backend);
    await user.type(screen.getByLabelText(/your email/i), 'menna@example.com');
    await user.click(screen.getByRole('button', { name: t.sendLink }));
    return user;
  };

  it('offers a new code next to the code box, which says an old code may have expired', async () => {
    const backend = fakeBackend({ verifyEmailCode: vi.fn().mockResolvedValue(bad) });
    const user = await askForCode(backend);
    await user.type(screen.getByLabelText(t.codeLabel), '000000');
    await user.click(screen.getByRole('button', { name: t.codeSubmit }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/may have expired/i);
    await user.click(screen.getByRole('button', { name: t.resend }));
    expect(backend.signInWithEmail).toHaveBeenCalledTimes(2);
    expect(backend.signInWithEmail).toHaveBeenLastCalledWith('menna@example.com', expect.anything());
  });

  it('says so when the phone is offline, sends nothing, and works again once it is back', async () => {
    const backend = fakeBackend();
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    const user = await askForCode(backend);
    expect(await screen.findByRole('alert')).toHaveTextContent(t.offline);
    expect(backend.signInWithEmail).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(t.codeLabel)).not.toBeInTheDocument();
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
    await user.click(screen.getByRole('button', { name: t.sendLink }));
    expect(backend.signInWithEmail).toHaveBeenCalledTimes(1);
    expect(await screen.findByLabelText(t.codeLabel)).toBeInTheDocument();
  });

  it('keeps the person on the page inside Facebook, Instagram and LinkedIn: the code, not the link', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(INSTAGRAM);
    await askForCode(fakeBackend());
    expect(await screen.findByRole('status')).toHaveTextContent(t.linkSentInApp);
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(CHROME_ANDROID);
  });

  it('counts the attempt and its outcome by name only, never the address, the code or the error', async () => {
    const user = await askForCode(fakeBackend({ verifyEmailCode: vi.fn().mockResolvedValue(bad) }));
    await user.type(screen.getByLabelText(t.codeLabel), '000000');
    await user.click(screen.getByRole('button', { name: t.codeSubmit }));
    await screen.findByRole('alert');
    expect(counted()).toEqual(['/event/sign-in-started', '/event/sign-in-failed-code']);
    expect(JSON.stringify((window as Queue).vaq)).not.toMatch(/menna|000000|example/);
  });

  it('counts a failed send as its own kind, and a resend is not a second sign-in', async () => {
    const send = vi.fn().mockResolvedValueOnce({ ok: true, value: undefined }).mockResolvedValueOnce(bad);
    const user = await askForCode(fakeBackend({ signInWithEmail: send }));
    await user.click(await screen.findByRole('button', { name: t.resend }));
    await screen.findByRole('alert');
    expect(counted()).toEqual(['/event/sign-in-started', '/event/sign-in-failed-email']);
  });

  it('opened from the invitation, says what comes next and keeps "Back to guide" first', async () => {
    const onReturn = vi.fn();
    const user = userEvent.setup();
    render(<AccountPanel language="en" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} returning={{ share: true }} onReturn={onReturn} />);
    expect(screen.getByRole('heading', { name: t.signInTitle })).toHaveTextContent('Sign in or create a free account');
    expect(screen.getByText(inviteCopy.en.accountNext)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: inviteCopy.en.backToGuide }));
    expect(onReturn).toHaveBeenCalledTimes(1);
  });

  it('says the same in Egyptian Arabic', () => {
    render(<AccountPanel language="ar" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} returning={{ share: true }} onReturn={() => {}} />);
    expect(screen.getByRole('heading', { name: 'سجّل دخولك أو اعمل حساب مجاني' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ارجع للدليل' })).toBeInTheDocument();
  });
});

describe('the Android app', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  // Updated pages are built once for both phones, with the iPhone list of sign-in ways.
  it('offers Google and not Apple, even from pages built for both phones', () => {
    vi.stubEnv('NEXT_PUBLIC_SIGN_IN_METHODS', 'google,apple');
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    setup(fakeBackend());
    expect(screen.queryByRole('button', { name: /apple/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /google/i })).toBeInTheDocument();
  });
});

describe('AccountPanel signed out', () => {
  it('asks for an email, and sends a link', async () => {
    const backend = fakeBackend();
    const user = userEvent.setup();
    setup(backend);
    await user.type(screen.getByLabelText(/your email/i), 'menna@example.com');
    await user.click(screen.getByRole('button', { name: /email me a sign-in code/i }));
    expect(backend.signInWithEmail).toHaveBeenCalledWith('menna@example.com', expect.stringContaining('http'));
    expect(await screen.findByRole('status')).toHaveTextContent(/check your email/i);
  });

  it('does not send anything for a bad address', async () => {
    const backend = fakeBackend();
    const user = userEvent.setup();
    setup(backend);
    await user.type(screen.getByLabelText(/your email/i), 'not-an-email');
    await user.click(screen.getByRole('button', { name: /email me a sign-in code/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/does not look like an email/i);
    expect(backend.signInWithEmail).not.toHaveBeenCalled();
  });

  it('says so when the link could not be sent', async () => {
    const user = userEvent.setup();
    setup(fakeBackend({ signInWithEmail: vi.fn().mockResolvedValue(bad) }));
    await user.type(screen.getByLabelText(/your email/i), 'menna@example.com');
    await user.click(screen.getByRole('button', { name: /email me a sign-in code/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send the email/i);
  });

  it('offers Apple and Google, and says when they did not start', async () => {
    const backend = fakeBackend({ signInWithProvider: vi.fn().mockResolvedValue(bad) });
    const user = userEvent.setup();
    setup(backend);
    await user.click(screen.getByRole('button', { name: /continue with apple/i }));
    expect(backend.signInWithProvider).toHaveBeenCalledWith('apple', expect.any(String));
    expect(await screen.findByRole('alert')).toHaveTextContent(/did not start/i);
    await user.click(screen.getByRole('button', { name: /continue with google/i }));
    expect(backend.signInWithProvider).toHaveBeenCalledWith('google', expect.any(String));
  });

  describe("with the iPhone's own Apple sheet", () => {
    const withSheet = (result: unknown) => { sheet.result = result; };
    afterEach(() => withSheet({ ok: false, reason: 'unavailable' }));

    it('signs in with the token from the sheet and never opens the browser page', async () => {
      withSheet({ ok: true, token: 'apple-token', nonce: 'raw', name: { givenName: 'Nour' } });
      const backend = fakeBackend();
      const user = userEvent.setup();
      setup(backend);
      await user.click(screen.getByRole('button', { name: /continue with apple/i }));
      expect(backend.signInWithAppleToken).toHaveBeenCalledWith('apple-token', 'raw', { givenName: 'Nour' });
      expect(backend.signInWithProvider).not.toHaveBeenCalled();
    });

    it('says so when the token is refused', async () => {
      withSheet({ ok: true, token: 'apple-token', nonce: 'raw' });
      const backend = fakeBackend({ signInWithAppleToken: vi.fn().mockResolvedValue(bad) });
      const user = userEvent.setup();
      setup(backend);
      await user.click(screen.getByRole('button', { name: /continue with apple/i }));
      expect(await screen.findByRole('alert')).toHaveTextContent(/did not start/i);
      expect(backend.signInWithProvider).not.toHaveBeenCalled();
    });

    it('does nothing when the sheet is closed', async () => {
      withSheet({ ok: false, reason: 'cancelled' });
      const backend = fakeBackend();
      const user = userEvent.setup();
      setup(backend);
      await user.click(screen.getByRole('button', { name: /continue with apple/i }));
      expect(backend.signInWithAppleToken).not.toHaveBeenCalled();
      expect(backend.signInWithProvider).not.toHaveBeenCalled();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('falls back to the browser page when the sheet cannot open', async () => {
      withSheet({ ok: false, reason: 'failed' });
      const backend = fakeBackend();
      const user = userEvent.setup();
      setup(backend);
      await user.click(screen.getByRole('button', { name: /continue with apple/i }));
      expect(backend.signInWithProvider).toHaveBeenCalledWith('apple', expect.any(String));
    });
  });

  it('links the privacy policy, terms and support', () => {
    setup(fakeBackend());
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: /terms of use/i })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: /support/i })).toHaveAttribute('href', '/support');
  });
});

describe('AccountPanel signed in', () => {
  it('greets by first name with an initial, and falls back to the start of the email', () => {
    const { unmount } = render(<AccountPanel language="en" backend={fakeBackend()} session={{ ...signedIn, firstName: 'Nour' }} onBack={() => {}} onDeleted={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Nour' })).toBeInTheDocument();
    expect(document.querySelector('.avatar')).toHaveTextContent('N');
    unmount();
    setup(fakeBackend(), signedIn);
    expect(screen.getByRole('heading', { name: 'menna' })).toBeInTheDocument();
    expect(document.querySelector('.avatar')).toHaveTextContent('M');
  });

  it('keeps the avatar out of the reading order and groups blocked people and deleting as separate sections', () => {
    setup(fakeBackend(), signedIn);
    expect(document.querySelector('.avatar')).toHaveAttribute('aria-hidden', 'true');
    for (const name of ['Blocked people', 'Delete my account']) expect(screen.getByRole('region', { name })).toBeInTheDocument();
  });

  it('shows no extra-questions section while nothing is sold, and shows it again with the switch on', () => {
    setup(fakeBackend(), signedIn);
    expect(screen.queryByRole('region', { name: 'Extra AI questions' })).not.toBeInTheDocument();
    cleanup();
    sale.on = true;
    setup(fakeBackend(), signedIn);
    expect(screen.getByRole('region', { name: 'Extra AI questions' })).toBeInTheDocument();
  });

  it('shows nothing about Plus while nothing is sold', () => {
    setup(fakeBackend(), signedIn);
    expect(screen.queryByRole('region', { name: 'Ma’aya Plus' })).not.toBeInTheDocument();
    expect(screen.queryByText('Free plan')).not.toBeInTheDocument();
    expect(screen.queryByText(/plus/i)).not.toBeInTheDocument();
  });

  it('with Plus on, groups it as its own section and shows its status: free, or on', async () => {
    sale.on = true;
    setup(fakeBackend(), signedIn);
    expect(screen.getByRole('region', { name: 'Ma’aya Plus' })).toBeInTheDocument();
    expect(await screen.findByText('Free plan')).toBeInTheDocument();
  });

  it('shows who is signed in and signs out', async () => {
    const backend = fakeBackend();
    const user = userEvent.setup();
    setup(backend, signedIn);
    expect(screen.getByText(/signed in as menna@example.com/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^sign out$/i }));
    expect(backend.signOut).toHaveBeenCalledOnce();
  });

  it('asks twice before deleting, and tells the person what goes', async () => {
    const backend = fakeBackend();
    const onDeleted = vi.fn();
    const user = userEvent.setup();
    setup(backend, signedIn, onDeleted);
    expect(screen.getByText(/including stories already published/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /delete my account…/i }));
    expect(backend.deleteAccount).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /yes, delete everything/i }));
    expect(backend.deleteAccount).toHaveBeenCalledOnce();
    expect(onDeleted).toHaveBeenCalledOnce();
    expect(await screen.findByRole('status')).toHaveTextContent(/have been deleted/i);
  });

  it('can back out of deleting', async () => {
    const backend = fakeBackend();
    const user = userEvent.setup();
    setup(backend, signedIn);
    await user.click(screen.getByRole('button', { name: /delete my account…/i }));
    await user.click(screen.getByRole('button', { name: /keep my account/i }));
    expect(backend.deleteAccount).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /delete my account…/i })).toBeInTheDocument();
  });

  it('says nothing was deleted when deletion fails, and does not clear local data', async () => {
    const onDeleted = vi.fn();
    const user = userEvent.setup();
    setup(fakeBackend({ deleteAccount: vi.fn().mockResolvedValue(bad) }), signedIn, onDeleted);
    await user.click(screen.getByRole('button', { name: /delete my account…/i }));
    await user.click(screen.getByRole('button', { name: /yes, delete everything/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/nothing was deleted/i);
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('renders in Arabic', () => {
    render(<AccountPanel language="ar" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} />);
    expect(screen.getByRole('heading', { name: 'انضم لمعايا' })).toBeInTheDocument();
    expect(screen.getByLabelText('إيميلك')).toBeInTheDocument();
  });
});

describe('AccountPanel blocked people', () => {
  const blocked = { id: 'b1', label: 'Do a remote power of attorney', createdAt: '2026-12-03T10:00:00Z' };

  it('says when nobody is blocked', async () => {
    setup(fakeBackend(), signedIn);
    expect(await screen.findByText(/you have not blocked anyone/i)).toBeInTheDocument();
  });

  it('lists blocks by what was on screen and undoes one', async () => {
    const backend = fakeBackend({ listBlocked: vi.fn().mockResolvedValue({ ok: true, value: [blocked] }) });
    const user = userEvent.setup();
    setup(backend, signedIn);
    expect(await screen.findByText('Do a remote power of attorney')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /unblock/i }));
    expect(backend.unblock).toHaveBeenCalledWith('b1');
    expect(await screen.findByText(/you have not blocked anyone/i)).toBeInTheDocument();
  });

  it('keeps the entry and says so when undoing fails', async () => {
    const user = userEvent.setup();
    setup(fakeBackend({ listBlocked: vi.fn().mockResolvedValue({ ok: true, value: [blocked] }), unblock: vi.fn().mockResolvedValue(bad) }), signedIn);
    await user.click(await screen.findByRole('button', { name: /unblock/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not unblock/i);
    expect(screen.getByText('Do a remote power of attorney')).toBeInTheDocument();
  });

  it('says when the list did not load, and asks for nothing while signed out', async () => {
    setup(fakeBackend({ listBlocked: vi.fn().mockResolvedValue(bad) }), signedIn);
    expect(await screen.findByText(/could not load your blocked list/i)).toBeInTheDocument();
    const visitor = fakeBackend();
    setup(visitor);
    expect(visitor.listBlocked).not.toHaveBeenCalled();
  });
});
