import { readFileSync } from 'node:fs';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetDirectoryCache } from '@/features/places/directory';
import { AgentPanel } from './agent-panel';
import { WaitingRoad } from './ahwa/waiting-road';
import { PlacesView } from './places-view';

vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

const road = () => document.querySelector('.wait-road');
const appears = () => vi.waitFor(() => expect(road()).not.toBeNull(), { timeout: 2000 });

// A request that stays open until the test lets it finish.
function held(body: unknown) {
  let finish: () => void = () => {};
  const answer = new Promise(resolve => { finish = () => resolve({ ok: true, status: 200, json: async () => body }); });
  vi.stubGlobal('fetch', vi.fn(() => answer));
  return () => finish();
}

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); resetDirectoryCache(); window.localStorage.clear(); });

describe('WaitingRoad', () => {
  it('stays out of the way for half a second, so a quick result does not flash', () => {
    vi.useFakeTimers();
    render(<WaitingRoad />);
    act(() => { vi.advanceTimersByTime(400); });
    expect(road()).toBeNull();
    act(() => { vi.advanceTimersByTime(100); });
    expect(road()).not.toBeNull();
    expect(road()).toHaveAttribute('aria-hidden', 'true');
    expect(road()?.querySelector('.scene-van')).not.toBeNull();
    expect(road()).toHaveTextContent('');
  });

  // The picture fills the strip by cropping. Wider than its own drawing, it grows and loses the van's roof.
  it('is never wider than its drawing, so the whole microbus shows', () => {
    vi.useFakeTimers();
    render(<WaitingRoad />);
    act(() => { vi.advanceTimersByTime(500); });
    const [, , width] = road()!.querySelector('svg')!.getAttribute('viewBox')!.split(' ');
    const rule = /\.wait-road \{[^}]*\}/.exec(readFileSync('src/app/globals.css', 'utf8'))?.[0];
    expect(rule).toContain(`max-inline-size: ${width}px`);
  });

  it('drives while an AI answer is on its way, and leaves when it arrives', async () => {
    const finish = held({ kind: 'not-covered' });
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    await user.type(screen.getByLabelText(/your question/i), 'remote power of attorney');
    await user.click(screen.getByRole('checkbox', { name: /i agree that my question is sent/i }));
    expect(road()).toBeNull();
    await user.click(screen.getByRole('button', { name: /^ask$/i }));
    await appears();
    await act(async () => { finish(); });
    await vi.waitFor(() => expect(road()).toBeNull());
  });

  it('drives while the map search runs, and leaves when it is done', async () => {
    const finish = held({ elements: [] });
    const user = userEvent.setup();
    render(<PlacesView language="en" onBack={() => {}} />);
    expect(road()).toBeNull();
    await user.click(screen.getByRole('button', { name: /find places here/i }));
    await appears();
    await act(async () => { finish(); });
    await vi.waitFor(() => expect(road()).toBeNull());
  });
});
