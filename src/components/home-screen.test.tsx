import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import userEvent from '@testing-library/user-event';
import HomeScreen from './home-screen';

describe('Mashya core experience', () => {
  it('introduces the product and offers the four core actions', () => {
    render(<HomeScreen />);
    expect(screen.getByRole('heading', { name: /what do you need to get done today/i })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /get help/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /share my experience/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /explore experiences/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /my journeys/i }).length).toBeGreaterThan(0);
  });

  it('keeps experiences empty and marks story submission as a non-published prototype', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /explore experiences/i })[0]);
    expect(screen.getByText(/no community stories here yet/i)).toBeInTheDocument();
    expect(document.querySelector('.community-block')).not.toBeNull();
    await user.click(screen.getAllByRole('button', { name: /share my experience/i })[0]);
    await user.type(screen.getByRole('textbox', { name: /what happened when you tried it/i }), 'A demo story');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/not sent or published/i);
  });

  it('lets a user add the sourced steps to the prototype journey checklist', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    await user.click(screen.getByRole('button', { name: /my journeys \+/i }));
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    expect(screen.getByText(/sign in to egypt digital/i)).toBeInTheDocument();
    expect(screen.getByText(/progress stays in this page/i)).toBeInTheDocument();
  });

  it('switches the visible experience to Arabic and RTL', () => {
    render(<HomeScreen />);
    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), { target: { value: 'ar' } });
    expect(screen.getByRole('main')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('heading', { name: /محتاج تخلّص إيه/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /محتاج مساعدة/i }).length).toBeGreaterThan(0);
  });
});

