/** Tailored checklists on the home screen: saving through the questions, two at once, and the switch off. */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { journeysCopy } from './journeys-copy';
import { findProcedure } from '@/knowledge/procedures/app-catalog';
import { COLLECTION_KEY, loadCollection } from '@/features/journey/collection';
import { JOURNEY_KEY } from '@/features/journey/storage';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));

const t = journeysCopy.en;
const passport = findProcedure('passport-new')!;
const step = (id: string) => passport.steps.find(item => item.id === id)!.text.en;
const saved = () => loadCollection(window.localStorage, findProcedure, new Date());
const legacy = (id: string, done: number) => JSON.stringify({ procedureId: id, checked: findProcedure(id)!.steps.map((_, i) => i < done), checkIns: {} });
const open = async () => {
  window.history.replaceState(null, '', '/#journeys');
  const user = userEvent.setup();
  render(<HomeScreen />);
  await screen.findByRole('heading', { level: 1 });
  return user;
};

beforeEach(() => { vi.stubEnv('NEXT_PUBLIC_MAAYA_TAILORED_JOURNEYS', '1'); });
afterEach(() => { cleanup(); vi.unstubAllEnvs(); window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

describe('tailored checklists', () => {
  it('moves the old checklist across, keeps the ticks, and ticks by step id from then on', async () => {
    window.localStorage.setItem(JOURNEY_KEY, legacy('passport-new', 1));
    const user = await open();
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes[0]).toBeChecked();
    await user.click(boxes[1]);
    expect(saved().journeys[0].done).toEqual(['id-card', 'student']);
    expect(JSON.parse(window.localStorage.getItem(JOURNEY_KEY)!).checked.slice(0, 3)).toEqual([true, true, false]);
  });

  it('changes the list after asking, without ticking or unticking anything else', async () => {
    window.localStorage.setItem(JOURNEY_KEY, legacy('passport-new', 1));
    const user = await open();
    await user.click(screen.getByRole('button', { name: t.change }));
    await user.click(screen.getAllByRole('radio', { name: t.no })[1]);
    await user.click(screen.getByRole('button', { name: t.review }));
    expect(within(screen.getByRole('list', { name: t.removed })).getByText(step('military'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.save }));
    expect(screen.queryByText(step('military'))).not.toBeInTheDocument();
    expect(saved().journeys[0].done).toEqual(['id-card']);
    expect(saved().journeys[0].steps.find(item => item.ref === 'student')!.status).toBe('check');
  });

  it('keeps two checklists apart and removes only after asking', async () => {
    window.localStorage.setItem(JOURNEY_KEY, legacy('national-id-renew', 1));
    await open();
    cleanup();
    window.localStorage.setItem(JOURNEY_KEY, legacy('passport-new', 0));
    const user = await open();
    expect(saved().journeys).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: findProcedure('national-id-renew')!.title.en }));
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
    await user.click(screen.getByRole('button', { name: t.remove }));
    expect(saved().journeys).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: t.remove }));
    expect(saved().journeys.map(journey => journey.procedureId)).toEqual(['passport-new']);
  });

  it('leaves everything as before with the switch off, including what the new format holds', async () => {
    window.localStorage.setItem(JOURNEY_KEY, legacy('passport-new', 1));
    await open();
    cleanup();
    vi.stubEnv('NEXT_PUBLIC_MAAYA_TAILORED_JOURNEYS', '');
    const stored = window.localStorage.getItem(COLLECTION_KEY);
    await open();
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
    expect(screen.queryByRole('button', { name: t.change })).not.toBeInTheDocument();
    expect(window.localStorage.getItem(COLLECTION_KEY)).toBe(stored);
  });
});
