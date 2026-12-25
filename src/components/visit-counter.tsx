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

/**
 * The few actions counted for the invitation to share an experience. Each is a fixed name from this list, counted as a page
 * under /event/, the same way screens are: a total per day, with no account, no cookie and nothing the person typed.
 * Whether it was a service, a step, an email or an error is never sent.
 */
export const COUNTED_EVENTS = [
  'step-ticked',
  'invite-shown', 'invite-opened', 'invite-dismissed',
  'sign-in-started', 'sign-in-done', 'sign-in-failed-email', 'sign-in-failed-code', 'sign-in-failed-provider',
  'story-sent',
] as const;
export type CountedEvent = (typeof COUNTED_EVENTS)[number];

export function countEvent(name: CountedEvent) {
  if (!(COUNTED_EVENTS as readonly string[]).includes(name)) return;
  send('pageview', { path: `/event/${name}` });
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
