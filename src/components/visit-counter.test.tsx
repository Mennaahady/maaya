import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { countsVisits } from '@/infrastructure/http/switches';
import { countScreen, VisitCounter, VISIT_SCRIPT } from './visit-counter';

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

  const views = () => (queue().vaq ?? []).filter(call => call[0] === 'pageview').map(call => (call[1] as { path: string }).path);

  it('counts the page itself, then each app screen by its name only, turning the host’s own tracking off', () => {
    render(<VisitCounter />);
    countScreen('places');
    expect((scripts()[0] as HTMLScriptElement).dataset.disableAutoTrack).toBe('1');
    expect(views()).toEqual([window.location.pathname, '/screen/places']);
  });

  it('strips addresses even for a screen counted before the counter is on the page', () => {
    countScreen('welcome');
    expect(queue().vaq![0]![0]).toBe('beforeSend');
    render(<VisitCounter />);
    expect(queue().vaq!.filter(call => call[0] === 'beforeSend')).toHaveLength(1);
  });

  it('never sends what follows the page address: sign-in codes or tokens', () => {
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
