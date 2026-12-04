import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { agentCopy } from './agent-copy';
import { findProcedure } from '@/lib/procedures/catalog';
import { giveAiConsent } from '@/lib/consent/ai-consent';
import { resetDirectoryCache } from '@/lib/places/directory';

vi.mock('@/lib/backend', () => ({ getBackend: vi.fn(() => null) }));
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
const before = (first: Element, second: Element) => Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

describe('Tapping a suggestion on the home page', () => {
  it('shows the steps at once, above everything else, with nothing more to press and nothing sent to the AI', async () => {
    giveAiConsent(window.localStorage);
    const mock = stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await tap(user, 'Emergency and help numbers');
    expect(screen.getByText(steps('help-numbers')[0])).toBeInTheDocument();
    expect(before(answer()!, screen.getByText(agentCopy.en.title))).toBe(true);
    expect(mock).not.toHaveBeenCalled();
  });

  it('asks only what must be confirmed first, and shows the steps the moment it is ticked', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    const procedure = findProcedure('residence-permit-appointment')!;
    await tap(user, 'Book a residence permit appointment');
    const condition = screen.getAllByRole('checkbox', { name: procedure.questions[0].label.en })[0];
    expect(before(condition, screen.getByText(agentCopy.en.title))).toBe(true);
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
    await user.click(screen.getAllByRole('button', { name: copy.en.continue })[0]);
    expect(answer()).toHaveTextContent(copy.en.verifiable);
    expect(screen.queryByText(steps(procedure.id)[0])).not.toBeInTheDocument();
  });

  it('picks the answer that fits who the person said they are', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: copy.en.audienceLabels.egyptian }));
    await tap(user, 'What can I bring back through customs?');
    expect(screen.queryByText(copy.en.otherAudience.replace('{audience}', copy.en.audienceNames.egyptian))).not.toBeInTheDocument();
  });

  it('opens the places it asks for in one tap', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await tap(user, 'Pharmacy near me');
    expect(await screen.findByText('Nile Pharmacy')).toBeInTheDocument();
  });

  it('goes back to the usual order once the person asks something else', async () => {
    stub();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await tap(user, 'Emergency and help numbers');
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    expect(answer()).toBeNull();
  });
});
