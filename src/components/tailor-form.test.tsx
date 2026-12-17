import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { planSteps } from '@/knowledge/rules/rules';
import { activeJourney, EMPTY, startJourney } from '@/features/journey/collection';
import { TailorForm } from './tailor-form';

afterEach(cleanup);
const NOW = new Date('2026-12-17T10:00:00Z');
const passport = findProcedure('passport-new')!;
const military = passport.steps.find(step => step.id === 'military')!.text.en;
const form = (over: Partial<Parameters<typeof TailorForm>[0]> = {}) => {
  const onSave = vi.fn();
  render(<TailorForm language="en" procedure={passport} find={findProcedure} now={NOW} onSave={onSave} onCancel={() => {}} {...over} />);
  return onSave;
};

describe('the questions before saving a checklist', () => {
  it('starts on not sure, says why it asks, and saves only after the list is reviewed', () => {
    const onSave = form();
    expect(screen.getByText('Students take one more paper.')).toBeTruthy();
    expect(screen.getAllByRole('radio', { name: 'I’m not sure' }).every(radio => (radio as HTMLInputElement).checked)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Show the list' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getAllByText('Check whether this applies to you.')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Save checklist' }));
    expect(onSave.mock.calls[0][0].map((step: { ref: string }) => step.ref)).toContain('military');
  });

  it('leaves out what was answered no', () => {
    const onSave = form();
    for (const radio of screen.getAllByRole('radio', { name: 'No' })) fireEvent.click(radio);
    fireEvent.click(screen.getByRole('button', { name: 'Show the list' }));
    expect(screen.queryByText(military)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save checklist' }));
    expect(onSave.mock.calls[0][0].map((step: { ref: string }) => step.ref)).not.toContain('military');
  });

  it('shows what would be added and removed from a saved checklist before replacing it', () => {
    const current = activeJourney(startJourney(EMPTY, 'passport-new', planSteps(passport, { student: 'yes', military: 'no' }, findProcedure, NOW).steps, findProcedure, NOW, null))!;
    form({ current });
    const [studentNo] = screen.getAllByRole('radio', { name: 'No' });
    fireEvent.click(studentNo);
    fireEvent.click(screen.getByRole('button', { name: 'Show the list' }));
    expect(screen.getByRole('list', { name: 'Added' }).textContent).toContain(military);
    expect(screen.getByRole('list', { name: 'Removed' }).textContent).toContain('enrolment');
  });
});
