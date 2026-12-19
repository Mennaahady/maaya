import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend } from '@/test/fake-backend';
import { accountCopy } from './account-copy';
import { AccountPanel } from './account-panel';
import { ModeratorSignIn } from './moderator-sign-in';

const t = accountCopy.en;
const CLIENT = 'client-123.apps.googleusercontent.com';

type Init = { client_id: string; nonce: string; callback: (response: { credential: string }) => void };
function stubGoogle() {
  const initialize = vi.fn<(options: Init) => void>();
  const renderButton = vi.fn((element: HTMLElement) => { element.append(Object.assign(document.createElement('div'), { textContent: 'Google button' })); });
  (window as unknown as { google?: unknown }).google = { accounts: { id: { initialize, renderButton } } };
  return { initialize, renderButton };
}

/** Google draws its button with a stylesheet of its own. Until that arrives the logo is drawn hundreds of pixels tall. */
function stubDrawnHeight(height: () => number) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const tall = this.parentElement?.classList.contains('google-button') ? height() : 0;
    return { x: 0, y: 0, top: 0, left: 0, right: 400, bottom: tall, width: 400, height: tall, toJSON: () => ({}) };
  });
}

async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

describe("Google's own sign-in button on the website", () => {
  beforeEach(() => { vi.stubEnv('NEXT_PUBLIC_SIGN_IN_METHODS', 'google'); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); delete (window as unknown as { google?: unknown }).google; });

  it('replaces our Google button when a client is set, and signs in with its token and the raw nonce', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    stubDrawnHeight(() => 44);
    const google = stubGoogle();
    const backend = fakeBackend({ signInWithGoogleToken: vi.fn().mockResolvedValue({ ok: true, value: undefined }) });
    render(<AccountPanel language="en" backend={backend} session={null} onBack={() => {}} onDeleted={() => {}} />);

    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('button', { name: t.google })).not.toBeInTheDocument());
    const options = google.initialize.mock.calls[0][0];
    expect(options.client_id).toBe(CLIENT);

    options.callback({ credential: 'id-token' });
    await waitFor(() => expect(backend.signInWithGoogleToken).toHaveBeenCalled());
    const [token, raw] = vi.mocked(backend.signInWithGoogleToken).mock.calls[0];
    expect(token).toBe('id-token');
    expect(raw.length).toBeGreaterThanOrEqual(32);
    // Google gets only the hash; Supabase checks the raw value against it.
    expect(options.nonce).toBe(await sha256Hex(raw));
    expect(backend.signInWithProvider).not.toHaveBeenCalled();
  });

  it('says so when the sign-in fails', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    const google = stubGoogle();
    const backend = fakeBackend({ signInWithGoogleToken: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) });
    render(<AccountPanel language="en" backend={backend} session={null} onBack={() => {}} onDeleted={() => {}} />);
    await waitFor(() => expect(google.initialize).toHaveBeenCalled());
    google.initialize.mock.calls[0][0].callback({ credential: 'id-token' });
    expect(await screen.findByText(t.providerRetry)).toBeInTheDocument();
  });

  it('keeps our own Google button when no client is set', () => {
    stubGoogle();
    render(<AccountPanel language="en" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} />);
    expect(screen.getByRole('button', { name: t.google })).toBeInTheDocument();
  });

  it('falls back to our own Google button when Google cannot be loaded', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    const loads: HTMLScriptElement[] = [];
    const append = document.head.appendChild.bind(document.head);
    vi.spyOn(document.head, 'appendChild').mockImplementation(node => { if (node instanceof HTMLScriptElement) { loads.push(node); queueMicrotask(() => node.dispatchEvent(new Event('error'))); return node; } return append(node); });
    render(<AccountPanel language="en" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} />);
    expect(await screen.findByRole('button', { name: t.google })).toBeInTheDocument();
    expect(loads[0]?.src).toBe('https://accounts.google.com/gsi/client');
    vi.restoreAllMocks();
  });

  it('shows our own button at once, and swaps to Google’s only once Google has drawn it properly', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    let drawn = 578;
    stubDrawnHeight(() => drawn);
    const google = stubGoogle();
    const { container } = render(<AccountPanel language="en" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} />);

    // Before Google's script has run, there is already a working button in the place.
    expect(screen.getByRole('button', { name: t.google })).toBeInTheDocument();
    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    // Google's button exists but is still drawn without its stylesheet: it stays out of sight and ours stays.
    expect(screen.getByRole('button', { name: t.google })).toBeInTheDocument();
    expect(container.querySelector('.google-button')).toHaveAttribute('data-ready', 'false');

    drawn = 44;
    await waitFor(() => expect(screen.queryByRole('button', { name: t.google })).not.toBeInTheDocument());
    expect(container.querySelector('.google-button')).toHaveAttribute('data-ready', 'true');
  });

  it('does not take Google’s empty wrapper, before the button is inside it, for a button drawn properly', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    stubDrawnHeight(() => 0);
    const google = stubGoogle();
    const { container } = render(<AccountPanel language="en" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} />);
    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    await new Promise(resolve => setTimeout(resolve, 350));
    expect(container.querySelector('.google-button')).toHaveAttribute('data-ready', 'false');
    expect(screen.getByRole('button', { name: t.google })).toBeInTheDocument();
  });

  it('measures the button itself, because its wrapper is stretched to the height of the box and always looks right', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    let drawn = 588;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const tall = this.getAttribute('role') === 'button' ? drawn : this.parentElement?.classList.contains('google-button') ? 44 : 0;
      return { x: 0, y: 0, top: 0, left: 0, right: 400, bottom: tall, width: 400, height: tall, toJSON: () => ({}) };
    });
    const initialize = vi.fn();
    const renderButton = vi.fn((element: HTMLElement) => {
      const wrapper = document.createElement('div');
      const button = document.createElement('div');
      button.setAttribute('role', 'button');
      wrapper.append(button);
      element.append(wrapper);
    });
    (window as unknown as { google?: unknown }).google = { accounts: { id: { initialize, renderButton } } };
    const { container } = render(<AccountPanel language="en" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} />);
    await waitFor(() => expect(renderButton).toHaveBeenCalled());
    await new Promise(resolve => setTimeout(resolve, 350));
    expect(container.querySelector('.google-button')).toHaveAttribute('data-ready', 'false');

    drawn = 44;
    await waitFor(() => expect(container.querySelector('.google-button')).toHaveAttribute('data-ready', 'true'));
  });

  it('gives up on Google’s button when it is never drawn properly, and keeps ours', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    // Hold back the four-second wait, so the test can end it at once.
    const waits: Array<() => void> = [];
    const realSetTimeout = globalThis.setTimeout;
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((handler: () => void, delay?: number) => {
      if (delay === 4000) { waits.push(handler); return 0; }
      return realSetTimeout(handler, delay);
    }) as unknown as typeof setTimeout);
    stubDrawnHeight(() => 578);
    const google = stubGoogle();
    const { container } = render(<AccountPanel language="en" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} />);
    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    expect(waits).toHaveLength(1);

    act(() => waits.forEach(end => end()));
    expect(container.querySelector('.google-button')).toBeNull();
    expect(screen.getByRole('button', { name: t.google })).toBeInTheDocument();
  });

  it('is used on the moderators’ sign-in too', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    stubDrawnHeight(() => 44);
    const google = stubGoogle();
    const backend = fakeBackend({ signInWithGoogleToken: vi.fn().mockResolvedValue({ ok: true, value: undefined }) });
    render(<ModeratorSignIn backend={backend} />);
    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Continue with Google' })).not.toBeInTheDocument());
    google.initialize.mock.calls[0][0].callback({ credential: 'id-token' });
    await waitFor(() => expect(backend.signInWithGoogleToken).toHaveBeenCalledWith('id-token', expect.any(String)));
  });
});
