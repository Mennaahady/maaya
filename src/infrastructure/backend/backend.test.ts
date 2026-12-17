import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { createSupabaseBackend, isEmail } from './backend';
import { parseBackendConfig } from './config';

const KEY = 'a'.repeat(40);

describe('parseBackendConfig', () => {
  it('is off unless both values are set and valid', () => {
    expect(parseBackendConfig(undefined, undefined)).toBeNull();
    expect(parseBackendConfig('https://abc.supabase.co', undefined)).toBeNull();
    expect(parseBackendConfig(undefined, KEY)).toBeNull();
    expect(parseBackendConfig('not a url', KEY)).toBeNull();
    expect(parseBackendConfig('https://abc.supabase.co', 'short')).toBeNull();
  });

  it('accepts https, trims the key, and keeps only the origin', () => {
    expect(parseBackendConfig('https://abc.supabase.co/some/path', ` ${KEY} `)).toEqual({ url: 'https://abc.supabase.co', anonKey: KEY });
  });

  it('refuses plain http except for a local Supabase', () => {
    expect(parseBackendConfig('http://abc.supabase.co', KEY)).toBeNull();
    expect(parseBackendConfig('http://localhost:54321', KEY)).toEqual({ url: 'http://localhost:54321', anonKey: KEY });
    expect(parseBackendConfig('http://127.0.0.1:54321', KEY)).not.toBeNull();
  });
});

describe('isEmail', () => {
  it('accepts normal addresses and rejects junk', () => {
    expect(isEmail('menna@example.com')).toBe(true);
    expect(isEmail(' menna@example.com ')).toBe(true);
    for (const bad of ['', 'menna', 'menna@', '@example.com', 'a b@example.com', 'a@b', `${'a'.repeat(250)}@example.com`]) expect(isEmail(bad)).toBe(false);
  });
});

type Fake = ReturnType<typeof fakeClient>;
function fakeClient(over: { session?: { user: { id: string; email?: string; user_metadata?: Record<string, unknown> } } | null; authError?: boolean; rpcError?: boolean; profile?: { audience: unknown } | null; dbError?: boolean } = {}) {
  const session = over.session === undefined ? { user: { id: 'u1', email: 'a@example.com' } } : over.session;
  const upsert = vi.fn().mockResolvedValue({ error: over.dbError ? new Error('db') : null });
  const unsubscribe = vi.fn();
  let listener: ((event: string, session: unknown) => void) | undefined;
  const auth = {
    getSession: vi.fn().mockResolvedValue({ data: { session }, error: null }),
    onAuthStateChange: vi.fn((cb: typeof listener) => { listener = cb; return { data: { subscription: { unsubscribe } } }; }),
    signInWithOtp: vi.fn().mockResolvedValue({ error: over.authError ? new Error('auth') : null }),
    verifyOtp: vi.fn().mockResolvedValue({ error: over.authError ? new Error('auth') : null }),
    signInWithOAuth: vi.fn().mockResolvedValue({ error: over.authError ? new Error('auth') : null }),
    signInWithIdToken: vi.fn().mockResolvedValue({ error: over.authError ? new Error('auth') : null }),
    updateUser: vi.fn().mockResolvedValue({ error: null }),
    signOut: vi.fn().mockResolvedValue({ error: over.authError ? new Error('auth') : null }),
  };
  const rpc = vi.fn().mockResolvedValue({ error: over.rpcError ? new Error('rpc') : null });
  const maybeSingle = vi.fn().mockResolvedValue({ data: over.profile === undefined ? { audience: 'tourist' } : over.profile, error: over.dbError ? new Error('db') : null });
  const from = vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle }) }), upsert }));
  return { client: { auth, rpc, from } as unknown as SupabaseClient, auth, rpc, from, upsert, unsubscribe, emit: (s: unknown) => listener?.('SIGNED_IN', s) };
}

describe('createSupabaseBackend', () => {
  const make = (over?: Parameters<typeof fakeClient>[0]): [ReturnType<typeof createSupabaseBackend>, Fake] => { const f = fakeClient(over); return [createSupabaseBackend(f.client), f]; };

  it('takes the first name the sign-in provider gave, when there is one', async () => {
    const full = await make({ session: { user: { id: 'u1', email: 'a@example.com', user_metadata: { full_name: 'Nour Hassan Ali' } } } })[0].getSession();
    expect(full).toEqual({ userId: 'u1', email: 'a@example.com', firstName: 'Nour' });
    const blank = await make({ session: { user: { id: 'u1', email: 'a@example.com', user_metadata: { full_name: '   ' } } } })[0].getSession();
    expect(blank).toEqual({ userId: 'u1', email: 'a@example.com' });
  });

  it('reads the session, and reports none when signed out', async () => {
    expect(await make()[0].getSession()).toEqual({ userId: 'u1', email: 'a@example.com' });
    expect(await make({ session: null })[0].getSession()).toBeNull();
  });

  it('passes session changes to the listener and stops listening on request', () => {
    const [backend, fake] = make();
    const seen: unknown[] = [];
    const stop = backend.onSessionChange(s => seen.push(s));
    fake.emit({ user: { id: 'u2', email: 'b@example.com' } });
    fake.emit(null);
    expect(seen).toEqual([{ userId: 'u2', email: 'b@example.com' }, null]);
    stop();
    expect(fake.unsubscribe).toHaveBeenCalledOnce();
  });

  it('sends a sign-in link only for a valid address', async () => {
    const [backend, fake] = make();
    expect(await backend.signInWithEmail('not an email')).toEqual({ ok: false, reason: 'failed' });
    expect(fake.auth.signInWithOtp).not.toHaveBeenCalled();
    expect(await backend.signInWithEmail(' a@example.com ', 'https://maaya.example/')).toEqual({ ok: true, value: undefined });
    expect(fake.auth.signInWithOtp).toHaveBeenCalledWith({ email: 'a@example.com', options: { emailRedirectTo: 'https://maaya.example/', shouldCreateUser: true } });
  });

  it("signs in with the token from Google's own button, passing the nonce on, and reports a failure", async () => {
    const [backend, fake] = make();
    expect((await backend.signInWithGoogleToken('id-token', 'raw-nonce')).ok).toBe(true);
    expect(fake.auth.signInWithIdToken).toHaveBeenCalledWith({ provider: 'google', token: 'id-token', nonce: 'raw-nonce' });
    expect((await make({ authError: true })[0].signInWithGoogleToken('id-token', 'raw-nonce')).ok).toBe(false);
    expect((await backend.signInWithGoogleToken('', 'raw-nonce')).ok).toBe(false);
  });

  it("signs in with the iPhone's own Apple sheet, passing the nonce on, and keeps the first name Apple gave", async () => {
    const [backend, fake] = make();
    expect((await backend.signInWithAppleToken('apple-token', 'raw-nonce', { givenName: ' Nour ', familyName: 'Adel' })).ok).toBe(true);
    expect(fake.auth.signInWithIdToken).toHaveBeenCalledWith({ provider: 'apple', token: 'apple-token', nonce: 'raw-nonce' });
    expect(fake.auth.updateUser).toHaveBeenCalledWith({ data: { given_name: 'Nour', full_name: 'Nour Adel' } });
  });

  it('does not ask Apple for a name it was not given, and still signs in if saving the name fails', async () => {
    const [backend, fake] = make();
    expect((await backend.signInWithAppleToken('apple-token', 'raw-nonce')).ok).toBe(true);
    expect(fake.auth.updateUser).not.toHaveBeenCalled();
    fake.auth.updateUser.mockRejectedValueOnce(new Error('offline'));
    expect((await backend.signInWithAppleToken('apple-token', 'raw-nonce', { givenName: 'Nour' })).ok).toBe(true);
  });

  it('reports a failed Apple sheet sign-in, and refuses a missing token or nonce', async () => {
    const [backend] = make();
    expect((await make({ authError: true })[0].signInWithAppleToken('apple-token', 'raw-nonce')).ok).toBe(false);
    expect((await backend.signInWithAppleToken('', 'raw-nonce')).ok).toBe(false);
    expect((await backend.signInWithAppleToken('apple-token', '')).ok).toBe(false);
  });

  it('signs in with Apple and Google, and reports a failure', async () => {
    const [backend, fake] = make();
    expect((await backend.signInWithProvider('apple', 'https://maaya.example/')).ok).toBe(true);
    expect(fake.auth.signInWithOAuth).toHaveBeenCalledWith({ provider: 'apple', options: { redirectTo: 'https://maaya.example/' } });
    expect((await make({ authError: true })[0].signInWithProvider('google')).ok).toBe(false);
  });

  it('signs out, and reports a failure', async () => {
    expect((await make()[0].signOut()).ok).toBe(true);
    expect((await make({ authError: true })[0].signOut()).ok).toBe(false);
  });

  it('deletes the account through the database function, then clears the session on this device', async () => {
    const [backend, fake] = make();
    expect((await backend.deleteAccount()).ok).toBe(true);
    expect(fake.rpc).toHaveBeenCalledWith('delete_my_account');
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('does not call the delete function when signed out, and keeps the session if deletion fails', async () => {
    const [out, outFake] = make({ session: null });
    expect(await out.deleteAccount()).toEqual({ ok: false, reason: 'signed-out' });
    expect(outFake.rpc).not.toHaveBeenCalled();
    const [broken, brokenFake] = make({ rpcError: true });
    expect(await broken.deleteAccount()).toEqual({ ok: false, reason: 'failed' });
    expect(brokenFake.auth.signOut).not.toHaveBeenCalled();
  });

  it('saves the audience on the signed-in person’s own profile', async () => {
    const [backend, fake] = make();
    expect((await backend.saveAudience('expat')).ok).toBe(true);
    expect(fake.upsert).toHaveBeenCalledWith({ id: 'u1', audience: 'expat' });
    expect(await make({ session: null })[0].saveAudience('expat')).toEqual({ ok: false, reason: 'signed-out' });
    expect((await make({ dbError: true })[0].saveAudience('expat')).ok).toBe(false);
  });

  it('loads the saved audience, and ignores a value that is not one of the three', async () => {
    expect(await make()[0].loadAudience()).toEqual({ ok: true, value: 'tourist' });
    expect(await make({ profile: null })[0].loadAudience()).toEqual({ ok: true, value: null });
    expect(await make({ profile: { audience: 'wizard' } })[0].loadAudience()).toEqual({ ok: true, value: null });
    expect(await make({ session: null })[0].loadAudience()).toEqual({ ok: false, reason: 'signed-out' });
  });
});

describe('sign-in in the store app', () => {
  const nativeOptions = () => ({ redirect: 'maaya://auth', open: vi.fn().mockResolvedValue(undefined) });

  it('opens the provider page in the phone’s browser sheet and returns to maaya://auth, without leaving the app page', async () => {
    const fake = fakeClient();
    const native = nativeOptions();
    fake.auth.signInWithOAuth.mockResolvedValue({ data: { url: 'https://accounts.example/oauth?x=1' }, error: null });
    const backend = createSupabaseBackend(fake.client, native);
    expect((await backend.signInWithProvider('apple', 'https://ignored.example/')).ok).toBe(true);
    expect(fake.auth.signInWithOAuth).toHaveBeenCalledWith({ provider: 'apple', options: { redirectTo: 'maaya://auth', skipBrowserRedirect: true } });
    expect(native.open).toHaveBeenCalledWith('https://accounts.example/oauth?x=1');
  });

  it('fails when the provider gives no page to open, or errors', async () => {
    const fake = fakeClient();
    const native = nativeOptions();
    fake.auth.signInWithOAuth.mockResolvedValueOnce({ data: {}, error: null }).mockResolvedValueOnce({ data: { url: 'x' }, error: new Error('no') });
    const backend = createSupabaseBackend(fake.client, native);
    expect((await backend.signInWithProvider('google')).ok).toBe(false);
    expect((await backend.signInWithProvider('google')).ok).toBe(false);
    expect(native.open).not.toHaveBeenCalled();
  });

  it('finishes a sign-in from a returned code, and from returned tokens', async () => {
    const fake = fakeClient();
    Object.assign(fake.auth, { exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }), setSession: vi.fn().mockResolvedValue({ error: null }) });
    const backend = createSupabaseBackend(fake.client, nativeOptions());
    expect((await backend.handleAuthLink('maaya://auth?code=abc')).ok).toBe(true);
    expect((fake.auth as unknown as { exchangeCodeForSession: ReturnType<typeof vi.fn> }).exchangeCodeForSession).toHaveBeenCalledWith('abc');
    expect((await backend.handleAuthLink('maaya://auth#access_token=a&refresh_token=r')).ok).toBe(true);
    expect((fake.auth as unknown as { setSession: ReturnType<typeof vi.fn> }).setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
  });

  it('does nothing for a link that is not ours or carries an error, and reports a failed exchange', async () => {
    const fake = fakeClient();
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: new Error('bad code') });
    Object.assign(fake.auth, { exchangeCodeForSession, setSession: vi.fn() });
    const backend = createSupabaseBackend(fake.client, nativeOptions());
    for (const url of ['https://evil.example/?code=abc', 'maaya://other?code=abc', 'maaya://auth?error=access_denied', 'maaya://auth']) expect((await backend.handleAuthLink(url)).ok).toBe(false);
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
    expect((await backend.handleAuthLink('maaya://auth?code=abc')).ok).toBe(false);
  });
});


describe('signing in with an emailed code', () => {
  it('checks the code against the address it was sent to', async () => {
    const fake = fakeClient();
    expect(await createSupabaseBackend(fake.client).verifyEmailCode(' a@example.com ', '123456')).toEqual({ ok: true, value: undefined });
    expect(fake.auth.verifyOtp).toHaveBeenCalledWith({ email: 'a@example.com', token: '123456', type: 'email' });
  });

  it('fails when Supabase refuses the code', async () => {
    const fake = fakeClient({ authError: true });
    expect(await createSupabaseBackend(fake.client).verifyEmailCode('a@example.com', '000000')).toEqual({ ok: false, reason: 'failed' });
  });
});
