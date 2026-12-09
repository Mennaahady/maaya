import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { countsVisits } from '@/lib/http/switches';
import { VisitCounter, VISIT_SCRIPT } from './visit-counter';

type Event = { type: 'pageview'; url: string };
type Queue = Window & { va?: unknown; vaq?: unknown[][] };

const scripts = () => document.querySelectorAll(`script[src="${VISIT_SCRIPT}"]`);
const queue = () => window as Queue;

afterEach(() => {
  scripts().forEach(script => script.remove());
  delete queue().va;
  delete queue().vaq;
});

describe('counting visits to the website', () => {
  it('loads the host’s counter from our own address, once', () => {
    render(<><VisitCounter /><VisitCounter /></>);
    expect(scripts()).toHaveLength(1);
    expect(VISIT_SCRIPT.startsWith('/')).toBe(true);
  });

  it('never sends what follows the page address: sign-in codes, tokens or the screen name', () => {
    render(<VisitCounter />);
    const [name, beforeSend] = queue().vaq![0] as [string, (event: Event) => Event];
    expect(name).toBe('beforeSend');
    const sent = beforeSend({ type: 'pageview', url: 'https://maayaapp.com/privacy?code=secret#access_token=secret' });
    expect(sent).toEqual({ type: 'pageview', url: 'https://maayaapp.com/privacy' });
  });

  it('runs only on the live website, never in the phone apps, test copies or a developer’s machine', () => {
    expect(countsVisits({ VERCEL_ENV: 'production' })).toBe(true);
    expect(countsVisits({ VERCEL_ENV: 'production', MAAYA_NATIVE_BUILD: '1' })).toBe(false);
    expect(countsVisits({ VERCEL_ENV: 'preview' })).toBe(false);
    expect(countsVisits({})).toBe(false);
  });
});
