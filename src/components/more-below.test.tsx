import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { MoreBelow } from './more-below';

vi.mock('@/lib/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

afterEach(() => { window.localStorage.clear(); document.body.replaceChildren(); });

/** jsdom lays nothing out, so the sizes of the scrolling screen are given by hand. */
function sized(element: HTMLElement, size: { full: number; shown: number; at?: number }) {
  const now = { full: size.full, shown: size.shown, at: size.at ?? 0 };
  Object.defineProperty(element, 'scrollHeight', { configurable: true, get: () => now.full });
  Object.defineProperty(element, 'clientHeight', { configurable: true, get: () => now.shown });
  Object.defineProperty(element, 'scrollTop', { configurable: true, get: () => now.at, set: value => { now.at = value; } });
  return now;
}

function stage(size: { full: number; shown: number }) {
  const element = document.createElement('div');
  element.id = 'content';
  document.body.append(element);
  return { element, now: sized(element, size) };
}

const cue = () => screen.queryByRole('button', { name: 'More below' });
const settle = () => act(() => new Promise<void>(done => setTimeout(done, 50)));

describe('The pointer to what is further down', () => {
  it('stays away when the screen holds everything', async () => {
    stage({ full: 600, shown: 600 });
    render(<MoreBelow target="content" label="More below" />);
    await settle();
    expect(cue()).toBeNull();
  });

  it('shows when there is more below, and a press moves down most of a screen', async () => {
    const { element } = stage({ full: 2000, shown: 600 });
    const scrollBy = vi.fn();
    element.scrollBy = scrollBy;
    render(<MoreBelow target="content" label="More below" />);
    await waitFor(() => expect(cue()).toBeInTheDocument());
    await userEvent.setup().click(cue()!);
    expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ top: 480 }));
  });

  it('goes once the bottom is reached', async () => {
    const { element, now } = stage({ full: 2000, shown: 600 });
    render(<MoreBelow target="content" label="More below" />);
    await waitFor(() => expect(cue()).toBeInTheDocument());
    now.at = 1400;
    fireEvent.scroll(element);
    expect(cue()).toBeNull();
  });

  it('steps aside once the reader has started scrolling, so it covers nothing they read', async () => {
    const { element, now } = stage({ full: 3000, shown: 600 });
    render(<MoreBelow target="content" label="More below" />);
    await waitFor(() => expect(cue()).toBeInTheDocument());
    now.at = 200;
    fireEvent.scroll(element);
    expect(cue()).toBeNull();
  });

  it('comes when the screen grows, as when steps appear', async () => {
    const { element, now } = stage({ full: 600, shown: 600 });
    render(<MoreBelow target="content" label="More below" />);
    await settle();
    now.full = 1800;
    element.append(document.createElement('ol'));
    await waitFor(() => expect(cue()).toBeInTheDocument());
  });

  it('is on the app screen, in the reader’s language', async () => {
    render(<HomeScreen />);
    const element = document.getElementById('app')!;
    sized(element, { full: 3000, shown: 600 });
    fireEvent.scroll(element);
    expect(screen.getByRole('button', { name: copy.en.moreBelow })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), { target: { value: 'ar' } });
    expect(screen.getByRole('button', { name: copy.ar.moreBelow })).toBeInTheDocument();
  });

  it('points down, and is left out on wide screens where the page has its own scrollbar', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');
    expect(styles).toMatch(/\.more-below \.icon \{[^}]*rotate\(90deg\)/);
    expect(styles).toMatch(/@media \(min-width: 960px\) \{[\s\S]*?\.more-below \{ display: none; \}/);
  });
});
