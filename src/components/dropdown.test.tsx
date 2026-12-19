import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { dropdown, pickOption } from '@/test/dropdown';
import { expectNoViolations } from '@/test/a11y';
import { Dropdown, type DropdownGroup } from './dropdown';

const GROUPS: DropdownGroup[] = [
  { options: [{ value: 'common', label: 'Everyday essentials' }] },
  { label: 'Health', options: [{ value: 'hospital', label: 'Hospitals', dot: 'group-health' }, { value: 'clinic', label: 'Clinics' }] },
  { label: 'Cars', options: [{ value: 'fuel', label: 'Petrol stations' }] },
];

function Harness({ onChange = () => {} }: { onChange?: (value: string) => void }) {
  const [value, setValue] = useState('common');
  return (
    <>
      <Dropdown label="What are you looking for?" value={value} groups={GROUPS} onChange={next => { setValue(next); onChange(next); }} />
      <button type="button">elsewhere</button>
    </>
  );
}

const box = () => dropdown(/what are you looking for/i);
const activeText = () => document.getElementById(box().getAttribute('aria-activedescendant') ?? '')?.textContent;

describe('Dropdown', () => {
  it('starts closed, shows the chosen option and is named by its label and that option', () => {
    render(<Harness />);
    expect(box()).toHaveAttribute('aria-expanded', 'false');
    expect(box()).toHaveTextContent('Everyday essentials');
    expect(box()).toHaveAccessibleName('What are you looking for? Everyday essentials');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('opens to grouped options, picks one by click, closes and keeps focus on the button', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);
    await user.click(box());
    expect(box()).toHaveAttribute('aria-expanded', 'true');
    expect(within(screen.getByRole('group', { name: 'Health' })).getAllByRole('option')).toHaveLength(2);
    expect(screen.getByRole('option', { name: 'Everyday essentials' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('option', { name: 'Clinics' }));
    expect(onChange).toHaveBeenCalledWith('clinic');
    expect(box()).toHaveAttribute('aria-expanded', 'false');
    expect(box()).toHaveTextContent('Clinics');
    expect(box()).toHaveFocus();
  });

  it('works from the keyboard: open, move with arrows, Home and End, pick with Enter, leave with Escape', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);
    await user.tab();
    expect(box()).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(box()).toHaveAttribute('aria-expanded', 'true');
    expect(activeText()).toBe('Everyday essentials');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(activeText()).toBe('Clinics');
    await user.keyboard('{End}');
    expect(activeText()).toBe('Petrol stations');
    await user.keyboard('{ArrowDown}');
    expect(activeText()).toBe('Petrol stations');
    await user.keyboard('{Home}h');
    expect(activeText()).toBe('Hospitals');
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('hospital');
    await user.keyboard(' ');
    expect(box()).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowDown}{Escape}');
    expect(box()).toHaveAttribute('aria-expanded', 'false');
    expect(box()).toHaveTextContent('Hospitals');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('closes when the person presses or tabs elsewhere, and does not report picking the same option', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);
    await user.click(box());
    await user.click(screen.getByRole('button', { name: 'elsewhere' }));
    expect(box()).toHaveAttribute('aria-expanded', 'false');
    await pickOption(user, /what are you looking for/i, 'Everyday essentials');
    expect(onChange).not.toHaveBeenCalled();
    await user.click(box());
    await user.tab();
    expect(box()).toHaveAttribute('aria-expanded', 'false');
  });

  it('has no accessibility violations, closed or open', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    await expectNoViolations(container);
    await user.click(box());
    await expectNoViolations(container);
  });
});
