import { render, screen, waitFor } from '@testing-library/react';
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

async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

describe("Google's own sign-in button on the website", () => {
  beforeEach(() => { vi.stubEnv('NEXT_PUBLIC_SIGN_IN_METHODS', 'google'); });
  afterEach(() => { vi.unstubAllEnvs(); delete (window as unknown as { google?: unknown }).google; });

  it('replaces our Google button when a client is set, and signs in with its token and the raw nonce', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    const google = stubGoogle();
    const backend = fakeBackend({ signInWithGoogleToken: vi.fn().mockResolvedValue({ ok: true, value: undefined }) });
    render(<AccountPanel language="en" backend={backend} session={null} onBack={() => {}} onDeleted={() => {}} />);

    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: t.google })).not.toBeInTheDocument();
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

  it('is used on the moderators’ sign-in too', async () => {
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', CLIENT);
    const google = stubGoogle();
    const backend = fakeBackend({ signInWithGoogleToken: vi.fn().mockResolvedValue({ ok: true, value: undefined }) });
    render(<ModeratorSignIn backend={backend} />);
    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).not.toBeInTheDocument();
    google.initialize.mock.calls[0][0].callback({ credential: 'id-token' });
    await waitFor(() => expect(backend.signInWithGoogleToken).toHaveBeenCalledWith('id-token', expect.any(String)));
  });
});
