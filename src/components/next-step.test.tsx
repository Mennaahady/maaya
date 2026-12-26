/** The next-step card: a changed checklist comes first, and a finished one offers what to do with it. */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextStep } from './next-step';
import { memoryCopy } from './memory-copy';
import { findProcedure } from '@/knowledge/procedures/app-catalog';
import type { SavedJourney } from '@/features/journey/collection';

const t = memoryCopy.en;
const passport = findProcedure('passport-new')!;
const ids = passport.steps.map(step => step.id);
const journey = (change: Partial<SavedJourney> = {}): SavedJourney => ({
  id: 'one', procedureId: passport.id, ruleVersion: 1, steps: ids.map(ref => ({ ref, status: 'required', mark: '' })),
  done: [], checkIns: {}, savedAt: '2026-12-17T10:00:00.000Z', owner: null, ...change,
});
const show = (item: SavedJourney) => {
  const props = { onOpen: vi.fn(), onArchive: vi.fn(), onRemind: vi.fn() };
  render(<NextStep language="en" journeys={[item]} find={findProcedure} now={new Date('2026-12-17T10:00:00Z')} {...props} />);
  return { ...props, user: userEvent.setup() };
};

afterEach(cleanup);

describe('NextStep', () => {
  it('asks for a review before naming a next step', () => {
    show(journey({ review: 'migrated' }));
    expect(screen.getByText(t.review)).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(t.nextStep))).not.toBeInTheDocument();
  });

  it('offers a reminder or archiving when every step is ticked, and ticks nothing itself', async () => {
    const { user, onRemind, onArchive } = show(journey({ done: ids }));
    await user.click(screen.getByRole('button', { name: t.remind }));
    await user.click(screen.getByRole('button', { name: t.archive }));
    expect(onRemind).toHaveBeenCalledWith('one');
    expect(onArchive).toHaveBeenCalledWith('one');
  });
});
