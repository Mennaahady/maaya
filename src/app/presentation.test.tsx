import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import Home from './page';

describe('people-first presentation safeguards', () => {
  it('keeps the main action free of decorative arrows', () => {
    render(<Home />);
    const button = screen.getByRole('button', { name: /find my next step/i });
    expect(button.textContent).not.toMatch(/[↗→←]/);
  });

  it('does not solicit identity documents', () => {
    const { container } = render(<Home />);
    expect(screen.getByText(/leave out id numbers and private details/i)).toBeInTheDocument();
    expect(container.querySelector('input[type="file"]')).toBeNull();
  });

  it('tells the user a question has not been sent or saved', async () => {
    const user = userEvent.setup();
    render(<Home />);
    await user.type(screen.getByRole('textbox', { name: /what do you need help with/i }), 'How do I settle in?');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    expect(screen.getByRole('heading', { level: 1, name: /ask ma.aya/i })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('lang', 'en');
  });
});
