'use client';

import { useEffect } from 'react';

/**
 * Vercel Web Analytics, from our own address so the Content-Security-Policy stays as it is. No cookies.
 * What it records is written out in the privacy policy (src/lib/legal/content.ts).
 */
export const VISIT_SCRIPT = '/_vercel/insights/script.js';

/** A sign-in code or token can follow a page's address, so only the address itself is sent. */
function addressOnly<T extends { url: string }>(event: T): T {
  const { origin, pathname } = new URL(event.url);
  return { ...event, url: `${origin}${pathname}` };
}

type CounterWindow = Window & { va?: (...args: unknown[]) => void; vaq?: unknown[] };

export function VisitCounter() {
  useEffect(() => {
    if (document.querySelector(`script[src="${VISIT_SCRIPT}"]`)) return;
    const page = window as CounterWindow;
    // Holds calls until the script arrives.
    page.va = page.va ?? ((...args: unknown[]) => { (page.vaq = page.vaq ?? []).push(args); });
    page.va('beforeSend', addressOnly);
    const script = document.createElement('script');
    script.src = VISIT_SCRIPT;
    script.defer = true;
    document.head.appendChild(script);
  }, []);
  return null;
}
