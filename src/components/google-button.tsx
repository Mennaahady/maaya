'use client';

import { useEffect, useRef, useState } from 'react';
import { loadGoogleId, newSignInNonce } from '@/infrastructure/auth/google-id';
import type { Language } from '@/shared/i18n/direction';

type Props = {
  clientId: string;
  language: Language;
  /** Called with Google's ID token and the raw nonce, for Supabase to check. */
  onToken: (token: string, nonce: string) => void;
  /** Shown instead when Google's script cannot be loaded: our own redirect button. */
  fallback: React.ReactNode;
};

/** Google's own "Continue with Google" button. If Google cannot be reached, the fallback button shows instead. */
export function GoogleButton({ clientId, language, onToken, fallback }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(onToken);
  useEffect(() => { latest.current = onToken; }, [onToken]);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [google, nonce] = await Promise.all([loadGoogleId(), newSignInNonce()]);
        if (!live || !box.current) return;
        google.initialize({ client_id: clientId, nonce: nonce.hashed, ux_mode: 'popup', use_fedcm_for_button: true, callback: response => latest.current(response.credential, nonce.raw) });
        box.current.replaceChildren();
        google.renderButton(box.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', locale: language, width: Math.min(box.current.clientWidth || 320, 400) });
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => { live = false; };
  }, [clientId, language]);

  if (failed) return <>{fallback}</>;
  return <div ref={box} className="google-button" />;
}
