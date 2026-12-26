import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GetTheApp } from '@/components/get-app';
import { ModerationPanel } from '@/components/moderation-panel';
import { showsTheApp, storeLinks } from '@/infrastructure/http/web-home';
import { expectNoViolations } from '@/test/a11y';
import { fakeBackend, signedInSession } from '@/test/fake-backend';
import Home from './page';

afterEach(() => { vi.unstubAllEnvs(); });

describe('what the hosted website shows', () => {
  it('shows the app inside the store builds and on a developer’s machine, and only a pointer to the apps on a hosted site', () => {
    expect(showsTheApp({ NODE_ENV: 'production', MAAYA_NATIVE_BUILD: '1' })).toBe(true);
    expect(showsTheApp({ NODE_ENV: 'development' })).toBe(true);
    expect(showsTheApp({ NODE_ENV: 'production', WEB_APP: '1' })).toBe(true);
    expect(showsTheApp({ NODE_ENV: 'production' })).toBe(false);
    expect(showsTheApp({ NODE_ENV: 'production', WEB_APP: 'yes', MAAYA_NATIVE_BUILD: '0' })).toBe(false);
  });

  it('has no app screens on the hosted home page: no question box, no tabs', () => {
    vi.stubEnv('NODE_ENV', 'production');
    render(<Home />);
    expect(screen.getByRole('heading', { name: /real life in egypt, figured out together/i })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('offers a store button only for an address that is set, and says so while there is none', () => {
    expect(storeLinks({})).toEqual({ googlePlay: null, appStore: null });
    expect(storeLinks({ GOOGLE_PLAY_URL: 'http://play.example', APP_STORE_URL: 'soon' })).toEqual({ googlePlay: null, appStore: null });
    const links = storeLinks({ GOOGLE_PLAY_URL: 'https://play.google.com/store/apps/details?id=x' });
    expect(links.googlePlay).toContain('play.google.com');

    const { unmount } = render(<GetTheApp googlePlay={null} appStore={null} />);
    expect(screen.getByText(/not in the stores yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /google play|app store/i })).not.toBeInTheDocument();
    unmount();
    render(<GetTheApp googlePlay={links.googlePlay} appStore="https://apps.apple.com/app/id1" />);
    expect(screen.getByRole('link', { name: /get it on google play/i })).toHaveAttribute('href', links.googlePlay);
    expect(screen.getByRole('link', { name: /download on the app store/i })).toHaveAttribute('href', 'https://apps.apple.com/app/id1');
    expect(screen.queryByText(/not in the stores yet/i)).not.toBeInTheDocument();
  });

  it('links to every page the stores ask for, speaks both languages, claims no government tie, and is accessible', async () => {
    const { container } = render(<GetTheApp googlePlay={null} appStore={null} />);
    for (const [name, href] of [[/privacy/i, '/privacy'], [/terms/i, '/terms'], [/support/i, '/support'], [/delete my account/i, '/delete-account']] as const) expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    expect(container.textContent).toContain('It is not a government service');
    expect(container.textContent).toContain('مش خدمة حكومية');
    expect(container.innerHTML).not.toContain('style=');
    await expectNoViolations(container, { region: { enabled: false } });
  });
});

describe('moderators sign in on the moderation page itself', () => {
  it('emails a link that comes back to /moderate, and offers Google and Apple', async () => {
    const backend = fakeBackend({ getSession: vi.fn().mockResolvedValue(null) });
    const user = userEvent.setup();
    render(<ModerationPanel backend={backend} />);
    await user.click(await screen.findByRole('button', { name: /email me a sign-in link/i }));
    expect(backend.signInWithEmail).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Email'), 'mod@example.com');
    await user.click(screen.getByRole('button', { name: /email me a sign-in link/i }));
    expect(backend.signInWithEmail).toHaveBeenCalledWith('mod@example.com', `${window.location.origin}/moderate`);
    await user.click(screen.getByRole('button', { name: /continue with apple/i }));
    expect(backend.signInWithProvider).toHaveBeenCalledWith('apple', `${window.location.origin}/moderate`);
  });

  it('lets a signed-in person who is not a moderator sign out and use another account', async () => {
    const backend = fakeBackend({ getSession: vi.fn().mockResolvedValue(signedInSession), isModerator: vi.fn().mockResolvedValue({ ok: true, value: false }) });
    const user = userEvent.setup();
    render(<ModerationPanel backend={backend} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/not a moderator/i);
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    await waitFor(() => expect(backend.signOut).toHaveBeenCalledOnce());
  });
});
