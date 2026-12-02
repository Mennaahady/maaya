'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Keeps the app's screens in the browser's history, so the back button (and Android's) goes to the screen
 * before instead of leaving the app. Each screen but home has an address ending in `#its-name`, which also
 * means reloading, or coming back from the privacy page, lands on the same screen. Next.js supports the native
 * history API for exactly this: no page is reloaded and no route changes.
 */
export function useViewHistory<View extends string>(views: readonly View[], home: View, onBack?: (view: View) => void): [View, (next: View) => void] {
  const [view, setView] = useState<View>(home);
  const current = useRef<View>(home);
  const handler = useRef(onBack);
  useEffect(() => { handler.current = onBack; });

  useEffect(() => {
    const fromAddress = (): View => {
      const name = window.location.hash.slice(1);
      return (views as readonly string[]).includes(name) ? (name as View) : home;
    };
    const show = (next: View) => { current.current = next; setView(next); };
    // The address is read after the first render, so the server and the browser render the same page.
    if (fromAddress() !== home) show(fromAddress());
    const popped = () => { const next = fromAddress(); show(next); handler.current?.(next); };
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
    // The list of screens never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function go(next: View) {
    if (next === current.current) { setView(next); return; }
    current.current = next;
    setView(next);
    window.history.pushState(null, '', next === home ? `${window.location.pathname}${window.location.search}` : `#${next}`);
  }

  return [view, go];
}
