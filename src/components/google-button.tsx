'use client';

import { useEffect, useRef, useState } from 'react';
import { loadGoogleId, newSignInNonce } from '@/infrastructure/auth/google-id';
import type { Language } from '@/shared/i18n/direction';

type Props = {
  clientId: string;
  language: Language;
  /** Called with Google's ID token and the raw nonce, for Supabase to check. */
  onToken: (token: string, nonce: string) => void;
  /** Our own redirect button. It shows at once, until Google's button is drawn, and for good if Google's never is. */
  fallback: React.ReactNode;
};

/** Google's button is 40 to 44 pixels high. Drawn before its stylesheet arrives, its logo alone is hundreds, and before it is built there is nothing. */
const DRAWN_AT_LEAST = 24;
const DRAWN_AT_MOST = 64;
/** How often to look. Google's box is cut to one line while hidden, so its size cannot be watched, only measured. */
const LOOK_EVERY_MS = 100;
/** How long to wait for Google's button to be drawn properly before keeping ours. */
const GIVE_UP_AFTER_MS = 4000;

type Look = 'waiting' | 'drawn' | 'failed';

/**
 * Google's own "Continue with Google" button. Our own button holds its place from the first moment, so nothing pops in.
 * Google's is kept out of sight until it is drawn properly, then takes over. If Google cannot be reached, or never
 * draws it properly, ours stays.
 */
export function GoogleButton({ clientId, language, onToken, fallback }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState<Look>('waiting');
  const latest = useRef(onToken);
  useEffect(() => { latest.current = onToken; }, [onToken]);

  useEffect(() => {
    let live = true;
    let looking: ReturnType<typeof setInterval> | undefined;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    // Measures the button itself. Its wrapper is stretched to the height of the box, which is cut to one line while
    // hidden, so the wrapper always looks the right size.
    const isDrawn = () => {
      const drawn = box.current?.querySelector('[role="button"], iframe') ?? box.current?.firstElementChild;
      const height = drawn ? drawn.getBoundingClientRect().height : 0;
      return height >= DRAWN_AT_LEAST && height <= DRAWN_AT_MOST;
    };
    const check = () => {
      if (!live || !isDrawn()) return;
      setLook('drawn');
      clearInterval(looking);
      clearTimeout(giveUp);
    };

    (async () => {
      try {
        const [google, nonce] = await Promise.all([loadGoogleId(), newSignInNonce()]);
        if (!live || !box.current) return;
        google.initialize({ client_id: clientId, nonce: nonce.hashed, ux_mode: 'popup', use_fedcm_for_button: true, callback: response => latest.current(response.credential, nonce.raw) });
        box.current.replaceChildren();
        google.renderButton(box.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', locale: language, width: Math.min(box.current.clientWidth || 320, 400) });
        looking = setInterval(check, LOOK_EVERY_MS);
        giveUp = setTimeout(() => { if (live) setLook(now => (now === 'drawn' ? now : 'failed')); }, GIVE_UP_AFTER_MS);
        check();
      } catch {
        if (live) setLook('failed');
      }
    })();

    return () => { live = false; clearInterval(looking); clearTimeout(giveUp); };
  }, [clientId, language]);

  // The same wrapper in every state, so our button is never torn down and rebuilt under a finger.
  return (
    <div className="google-slot">
      {look !== 'drawn' && fallback}
      {look !== 'failed' && <div ref={box} className="google-button" data-ready={look === 'drawn'} />}
    </div>
  );
}
