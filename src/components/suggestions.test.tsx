import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { agentCopy } from './agent-copy';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { giveAiConsent } from '@/features/consent/ai-consent';
import { resetDirectoryCache } from '@/features/places/directory';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

const index = { release: '2026-11-18.0', builtOn: '2026-12-02', source: 'Overture', license: 'CDLA-Permissive-2.0', cell: 0.02, bounds: { south: 29.75, west: 30.85, north: 30.3, east: 31.75 }, tiles: 1, places: 1, counts: {} };
const tile = [['f1', 'pharmacy', 30.0446, 31.2359, 'Nile Pharmacy', '', '', 80]];
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const stub = () => {
  const mock = vi.fn(async (url: string) => (url === '/places/index.json' ? ok(index) : url.startsWith('/places/tiles/') ? ok(tile) : ok({ kind: 'not-covered' })));
  vi.stubGlobal('fetch', mock);
  return mock;
};

// A day on which the sources are in date, so these tests do not start failing when one is due to be read again.
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-04T09:00:00Z')); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); window.localStorage.clear(); resetDirectoryCache(); });

const answer = () => document.getElementById('source-title');
const steps = (id: string) => findProcedure(id)!.steps.map(step => step.text.en);
const tap = (user: ReturnType<typeof userEvent.setup>, name: string) => user.click(screen.getByRole('button', { name }));

describe('Tapping a suggestion on the home page', () => {
  it('shows the steps at once, on their own, with nothing more to press and nothing sent to the AI', async () => {
    giveAiConsent(window.localStorage);
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await tap(user, 'Emergency and help numbers');
    expect(screen.getByText(steps('help-numbers')[0])).toBeInTheDocument();
    // Nothing else that could be tapped by mistake, or that would move the answer when it was.
    expect(screen.queryByText(agentCopy.en.title)).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    // The partner list may be read for a card under the steps; nothing goes to the AI.
    expect(mock.mock.calls.filter(call => String(call[0]).includes('/api/agent'))).toEqual([]);
  });

  it('asks only what must be confirmed first, and shows the steps the moment it is ticked', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    const procedure = findProcedure('residence-permit-appointment')!;
    await tap(user, 'Book a residence permit appointment');
    const condition = screen.getByRole('checkbox', { name: procedure.questions[0].label.en });
    expect(screen.queryByText(steps(procedure.id)[0])).not.toBeInTheDocument();
    await user.click(condition);
    expect(screen.getByText(steps(procedure.id)[0])).toBeInTheDocument();
  });

  it('still says why there are no steps when the condition is not true for the person', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    const procedure = findProcedure('residence-permit-appointment')!;
    await tap(user, 'Book a residence permit appointment');
    await user.click(screen.getByRole('button', { name: copy.en.continue }));
    expect(answer()).toHaveTextContent(copy.en.verifiable);
    expect(screen.queryByText(steps(procedure.id)[0])).not.toBeInTheDocument();
  });

  it('picks the answer that fits who the person said they are', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: copy.en.audienceLabels.egyptian }));
    await tap(user, copy.en.moreStarts);
    await tap(user, 'What can I bring back through customs?');
    expect(screen.queryByText(copy.en.otherAudience.replace('{audience}', copy.en.audienceNames.egyptian))).not.toBeInTheDocument();
  });

  it('opens the places it asks for in one tap', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await tap(user, copy.en.moreStarts);
    await tap(user, 'Pharmacy near me');
    expect(await screen.findByText('Nile Pharmacy')).toBeInTheDocument();
  });

  it('opens the ways to ask, at the top, only when the person asks something else', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await tap(user, 'Emergency and help numbers');
    const stage = document.getElementById('app')!;
    let top = 600;
    Object.defineProperty(stage, 'scrollTop', { configurable: true, get: () => top, set: value => { top = value; } });
    await tap(user, copy.en.askElse);
    expect(answer()).toBeNull();
    expect(screen.getByText(agentCopy.en.title)).toBeInTheDocument();
    expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    expect(top).toBe(0);
  });
});

describe('Moving between screens', () => {
  it('starts every screen at its top, and moves focus to the heading without scrolling to it', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    const stage = document.getElementById('app')!;
    let top = 600;
    Object.defineProperty(stage, 'scrollTop', { configurable: true, get: () => top, set: value => { top = value; } });
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    await user.click(screen.getByRole('button', { name: /^my journeys$/i }));
    expect(top).toBe(0);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
  });
});
