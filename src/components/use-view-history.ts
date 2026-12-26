'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Keeps the app's screens in the browser's history, so the back button (and Android's) goes to the screen
 * before instead of leaving the app. Each screen but home has an address ending in `#its-name`, which also
 * means reloading, or coming back from the privacy page, lands on the same screen. Next.js supports the native
 * history API for exactly this: no page is reloaded and no route changes.
 */
/** On a phone the app is what scrolls, on a wide screen the page does. */
const scrollTop = () => document.getElementById('app')?.scrollTop || document.documentElement.scrollTop;

export function useViewHistory<View extends string>(views: readonly View[], home: View, onBack?: (view: View, scroll: number) => void): [View, (next: View) => void, () => void, View | null] {
  const [view, setView] = useState<View>(home);
  const current = useRef<View>(home);
  const handler = useRef(onBack);
  // The screen this one was opened from, if it was opened inside the app.
  const [origin, setOrigin] = useState<View | null>(null);
  useEffect(() => { handler.current = onBack; });

  useEffect(() => {
    const fromAddress = (): View => {
      const name = window.location.hash.slice(1);
      return (views as readonly string[]).includes(name) ? (name as View) : home;
    };
    const show = (next: View) => { current.current = next; setView(next); };
    // The address is read after the first render, so the server and the browser render the same page.
    if (fromAddress() !== home) show(fromAddress());
    const popped = (event: PopStateEvent) => {
      const next = fromAddress();
      show(next);
      setOrigin(event.state?.from ?? null);
      handler.current?.(next, event.state?.scroll ?? 0);
    };
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
    // The list of screens never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function go(next: View) {
    if (next === current.current) { setView(next); return; }
    const from = current.current;
    // Where the person had got to is kept with the screen they are leaving, so any way back returns them there.
    window.history.replaceState({ ...window.history.state, scroll: scrollTop() }, '');
    current.current = next;
    setView(next);
    setOrigin(from);
    window.history.pushState({ from }, '', next === home ? `${window.location.pathname}${window.location.search}` : `#${next}`);
  }

  /** Back to the screen this one was opened from, or home when the app was opened straight on it. */
  function back() {
    if (window.history.state?.from) window.history.back();
    else go(home);
  }

  return [view, go, back, origin];
}
