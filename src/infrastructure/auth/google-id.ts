import { GOOGLE_SIGN_IN } from '@/infrastructure/http/csp';

/**
 * Google's own sign-in button (Google Identity Services). Used on the website so Google's screen says
 * "continue to maayaapp.com" rather than naming the Supabase address. The store apps keep the browser-sheet
 * sign-in, because this button does not work inside an app's web view.
 */
export const GSI_SCRIPT = `${GOOGLE_SIGN_IN}client`;

export type GoogleIdApi = {
  initialize(options: { client_id: string; nonce: string; callback: (response: { credential: string }) => void; ux_mode?: 'popup'; use_fedcm_for_button?: boolean }): void;
  renderButton(element: HTMLElement, options: Record<string, string | number>): void;
};

/** The client set up for the website, or null when the website should keep the redirect sign-in. */
export function googleClientId(): string | null {
  const id = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '').trim();
  return id.endsWith('.apps.googleusercontent.com') ? id : null;
}

const api = () => (window as unknown as { google?: { accounts?: { id?: GoogleIdApi } } }).google?.accounts?.id;

let loading: Promise<GoogleIdApi> | null = null;

/** Loads Google's script once. Rejects if it is blocked or does not arrive, so the caller can fall back. */
export function loadGoogleId(): Promise<GoogleIdApi> {
  const ready = api();
  if (ready) return Promise.resolve(ready);
  loading ??= new Promise<GoogleIdApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GSI_SCRIPT;
    script.async = true;
    script.addEventListener('load', () => { const loaded = api(); if (loaded) resolve(loaded); else reject(new Error('google id missing')); });
    script.addEventListener('error', () => reject(new Error('google id blocked')));
    document.head.appendChild(script);
  }).catch(error => { loading = null; throw error; });
  return loading;
}

/** A fresh random nonce: the raw value goes to Supabase, its SHA-256 (hex) to Google. */
export async function newSignInNonce(): Promise<{ raw: string; hashed: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const raw = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  const hashed = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return { raw, hashed };
}
