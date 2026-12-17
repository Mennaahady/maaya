import type { SupabaseClient } from '@supabase/supabase-js';
import { isAudience, type Audience } from '@/features/audience/audience';
import { parseAuthLink } from '@/infrastructure/native/auth-link';
import { createSupabaseModeration, type Moderation } from './moderation';
import { createSupabasePlus, type PlusApi } from './plus';
import { createSupabasePeople, type People, type Result } from './people';

export type { Result } from './people';

/** firstName is what the sign-in provider calls this person. It greets them, and can sign a story if they choose. */
export type Session = { userId: string; email: string | null; firstName?: string };

export type Provider = 'apple' | 'google';

/** Sign-in and the account. */
export type Auth = {
  getSession(): Promise<Session | null>;
  /** Calls back on sign-in, sign-out and token refresh. Returns a function that stops listening. */
  onSessionChange(listener: (session: Session | null) => void): () => void;
  /** Emails a one-time sign-in code and link. Same message whether or not the address already has an account. */
  signInWithEmail(email: string, redirectTo?: string): Promise<Result>;
  /** Signs in with the code from that email. It is typed where it was asked for, so it works inside another app’s browser. */
  verifyEmailCode(email: string, code: string): Promise<Result>;
  signInWithProvider(provider: Provider, redirectTo?: string): Promise<Result>;
  /** Website only: the ID token from Google's own button, and the raw nonce whose hash Google was given. */
  signInWithGoogleToken(token: string, nonce: string): Promise<Result>;
  /** iPhone app: the identity token from the phone's own Sign in with Apple sheet, and the raw nonce whose SHA-256 Apple was given. The name is only there the first time. */
  signInWithAppleToken(token: string, nonce: string, name?: { givenName?: string; familyName?: string }): Promise<Result>;
  /** Finish a sign-in that came back to the app as a link (maaya://auth...). Ignores any other link. */
  handleAuthLink(url: string): Promise<Result>;
  signOut(): Promise<Result>;
  /** Deletes the account and everything it wrote, then signs out. */
  deleteAccount(): Promise<Result>;
  loadAudience(): Promise<Result<Audience | null>>;
  saveAudience(audience: Audience): Promise<Result>;
};

/** What the app asks of the server. The real one talks to Supabase; tests pass a fake. */
export type Backend = Auth & People & Moderation & PlusApi;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (value: string) => value.length <= 254 && EMAIL.test(value.trim());

type User = { id: string; email?: string | null; user_metadata?: Record<string, unknown> };
const firstNameOf = (user: User) => {
  const given = [user.user_metadata?.given_name, user.user_metadata?.full_name, user.user_metadata?.name].find(value => typeof value === 'string' && value.trim() !== '');
  return typeof given === 'string' ? given.trim().split(/\s+/)[0].slice(0, 30) : undefined;
};
const toSession = (user: User | null | undefined): Session | null => {
  if (!user) return null;
  const firstName = firstNameOf(user);
  return { userId: user.id, email: user.email ?? null, ...(firstName ? { firstName } : {}) };
};
const ok = (): Result => ({ ok: true, value: undefined });
const failed = (): Result<never> => ({ ok: false, reason: 'failed' });

/** Only in the store apps: where sign-in returns to, and how to open a page in the phone's browser sheet. */
export type NativeAuth = { redirect: string; open: (url: string) => Promise<void> };

export function createSupabaseBackend(client: SupabaseClient, native?: NativeAuth): Backend {
  const getSession = async (): Promise<Session | null> => {
    const { data, error } = await client.auth.getSession();
    return error ? null : toSession(data.session?.user);
  };

  return {
    ...createSupabasePeople(client, async () => (await getSession())?.userId ?? null),
    ...createSupabaseModeration(client, async () => (await getSession())?.userId ?? null),
    ...createSupabasePlus(client),
    getSession,

    onSessionChange(listener) {
      const { data } = client.auth.onAuthStateChange((_event, session) => listener(toSession(session?.user)));
      return () => data.subscription.unsubscribe();
    },

    async signInWithEmail(email, redirectTo) {
      if (!isEmail(email)) return failed();
      try {
        const { error } = await client.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo, shouldCreateUser: true } });
        return error ? failed() : ok();
      } catch { return failed(); }
    },

    async verifyEmailCode(email, code) {
      try {
        const { error } = await client.auth.verifyOtp({ email: email.trim(), token: code, type: 'email' });
        return error ? failed() : ok();
      } catch { return failed(); }
    },

    async signInWithProvider(provider, redirectTo) {
      try {
        if (native) {
          // In the app the provider's page opens in the phone's browser sheet and returns through maaya://auth.
          const { data, error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: native.redirect, skipBrowserRedirect: true } });
          if (error || !data?.url) return failed();
          await native.open(data.url);
          return ok();
        }
        const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo } });
        return error ? failed() : ok();
      } catch { return failed(); }
    },

    async signInWithGoogleToken(token, nonce) {
      if (!token || !nonce) return failed();
      try {
        const { error } = await client.auth.signInWithIdToken({ provider: 'google', token, nonce });
        return error ? failed() : ok();
      } catch { return failed(); }
    },

    async signInWithAppleToken(token, nonce, name) {
      if (!token || !nonce) return failed();
      try {
        const { error } = await client.auth.signInWithIdToken({ provider: 'apple', token, nonce });
        if (error) return failed();
        // Apple's token carries no name, and gives it only on the first sign-in. Keep it so the app can greet by first name.
        const given = name?.givenName?.trim();
        if (given) {
          const full = [given, name?.familyName?.trim()].filter(Boolean).join(' ');
          try { await client.auth.updateUser({ data: { given_name: given, full_name: full } }); } catch { /* signed in; the greeting falls back to the email */ }
        }
        return ok();
      } catch { return failed(); }
    },

    async handleAuthLink(url) {
      const link = parseAuthLink(url);
      if (!link || link.kind === 'error') return failed();
      try {
        const { error } = link.kind === 'code'
          ? await client.auth.exchangeCodeForSession(link.code)
          : await client.auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
        return error ? failed() : ok();
      } catch { return failed(); }
    },

    async signOut() {
      try {
        const { error } = await client.auth.signOut();
        return error ? failed() : ok();
      } catch { return failed(); }
    },

    async deleteAccount() {
      try {
        if (!(await getSession())) return { ok: false, reason: 'signed-out' };
        const { error } = await client.rpc('delete_my_account');
        if (error) return failed();
        // The account is gone, so the stored session is dead. Clear it on this device too.
        await client.auth.signOut({ scope: 'local' });
        return ok();
      } catch { return failed(); }
    },

    async loadAudience() {
      try {
        const session = await getSession();
        if (!session) return { ok: false, reason: 'signed-out' };
        const { data, error } = await client.from('profiles').select('audience').eq('id', session.userId).maybeSingle();
        if (error) return failed();
        return { ok: true, value: isAudience(data?.audience) ? data.audience : null };
      } catch { return failed(); }
    },

    async saveAudience(audience) {
      try {
        const session = await getSession();
        if (!session) return { ok: false, reason: 'signed-out' };
        const { error } = await client.from('profiles').upsert({ id: session.userId, audience });
        return error ? failed() : ok();
      } catch { return failed(); }
    },
  };
}
