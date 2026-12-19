'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Vercel Web Analytics, from our own address so the Content-Security-Policy stays as it is. No cookies.
 * What it records is written out in the privacy policy (src/features/legal/content.ts).
 */
export const VISIT_SCRIPT = '/_vercel/insights/script.js';

/** A sign-in code or token can follow a page's address, so only the address itself is sent. */
function addressOnly<T extends { url: string }>(event: T): T {
  const { origin, pathname } = new URL(event.url);
  return { ...event, url: `${origin}${pathname}` };
}

type CounterWindow = Window & { va?: (...args: unknown[]) => void; vaq?: unknown[] };

/** The counter's queue, which holds calls until the script arrives. It strips addresses from its very first call. */
function send(...call: unknown[]) {
  const page = window as CounterWindow;
  if (!page.va) {
    page.va = (...args: unknown[]) => { (page.vaq = page.vaq ?? []).push(args); };
    page.va('beforeSend', addressOnly);
  }
  page.va(...call);
}

/**
 * The app's screens share one page address, so each is counted under /screen/ with its name from our own fixed list.
 * Nothing is sent where the counter is not on the page: the calls only wait in the queue.
 */
export function countScreen(name: string) {
  send('pageview', { path: `/screen/${name}` });
}

export function VisitCounter() {
  const pathname = usePathname();

  useEffect(() => {
    if (document.querySelector(`script[src="${VISIT_SCRIPT}"]`)) return;
    const script = document.createElement('script');
    script.src = VISIT_SCRIPT;
    script.defer = true;
    // Pages and screens are counted by us. Left on its own, the script would repeat the last screen's name.
    script.dataset.disableAutoTrack = '1';
    document.head.appendChild(script);
  }, []);

  useEffect(() => { send('pageview', { path: pathname ?? window.location.pathname }); }, [pathname]);

  return null;
}
