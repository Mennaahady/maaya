/** My journeys and Share: what an empty screen shows, how a saved checklist is picked up, and what Share says before sending. */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { placesCopy } from './places-copy';
import { shareCopy } from './share-copy';
import { findProcedure } from '@/knowledge/procedures/app-catalog';
import { JOURNEY_KEY } from '@/features/journey/storage';
import { getBackend } from '@/infrastructure/backend';
import { fakeBackend } from '@/test/fake-backend';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));

afterEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); vi.mocked(getBackend).mockReturnValue(null); });

const procedure = findProcedure('national-id-renew')!;
const save = (done: number) => window.localStorage.setItem(JOURNEY_KEY, JSON.stringify({ procedureId: procedure.id, checked: procedure.steps.map((_, i) => i < done), checkIns: {} }));
const at = async (hash: string) => {
  window.history.replaceState(null, '', `/#${hash}`);
  const user = userEvent.setup();
  render(<HomeScreen />);
  await screen.findByRole('heading', { level: 1 });
  return user;
};

describe('My journeys with nothing saved', () => {
  it('shows an example that says it is one, cannot be ticked and is never saved', async () => {
    await at('journeys');
    const example = screen.getByRole('list', { name: copy.en.sampleTitle });
    expect(within(example).getAllByRole('listitem')).toHaveLength(copy.en.sampleSteps.length);
    expect(screen.getByText(copy.en.sampleNote)).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(JOURNEY_KEY)).toBeNull();
  });

  it('starts a checklist at the choice of service', async () => {
    const user = await at('journeys');
    await user.click(screen.getByRole('button', { name: copy.en.startChecklist }));
    expect(screen.getByRole('radiogroup', { name: copy.en.selectType })).toBeInTheDocument();
  });
});

describe('My journeys with a checklist going', () => {
  it('names the service, counts the progress and offers to continue at the next step', async () => {
    save(1);
    await at('journeys');
    expect(await screen.findByText(procedure.title.en)).toBeInTheDocument();
    expect(screen.getByText(`1 / ${procedure.steps.length}`)).toBeInTheDocument();
    const next = screen.getAllByRole('listitem')[1];
    expect(within(next).getByRole('button', { name: copy.en.continueStep })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: copy.en.continueStep })).toHaveLength(1);
  });

  it('continues into that service’s steps and keeps the ticks', async () => {
    save(1);
    const user = await at('journeys');
    await user.click(await screen.findByRole('button', { name: copy.en.continueStep }));
    expect(window.location.hash).toBe('#help');
    expect(screen.getAllByText(procedure.title.en).length).toBeGreaterThan(0);
    expect(JSON.parse(window.localStorage.getItem(JOURNEY_KEY)!).checked[0]).toBe(true);
  });

  it('has no continue button once every step is done', async () => {
    save(procedure.steps.length);
    await at('journeys');
    await screen.findByText(procedure.title.en);
    expect(screen.queryByRole('button', { name: copy.en.continueStep })).not.toBeInTheDocument();
  });
});

describe('Share', () => {
  it('offers the way back to Explore while sharing is not open', async () => {
    const user = await at('share');
    await user.click(screen.getByRole('button', { name: placesCopy.en.backExplore }));
    expect(screen.getByRole('heading', { level: 1, name: copy.en.learnTitle })).toBeInTheDocument();
  });

  it('says what becomes public before anything is written, with short examples in the fields', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend());
    await at('share');
    expect(await screen.findByText(shareCopy.en.publicNote)).toBeInTheDocument();
    expect(screen.getByLabelText(shareCopy.en.goal.label)).toHaveAttribute('placeholder', 'Transfer an electricity bill');
  });
});
