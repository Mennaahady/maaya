import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import Home from './page';

describe('home navigator shell', () => {
  it('leads with people figuring out everyday life together', () => {
    render(<Home />);

    expect(screen.getByRole('heading', { name: /what do you need to get done today/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /start here/i })).toBeInTheDocument();
  });

  it('keeps helpful information in the background of lived experience', async () => {
    const user = userEvent.setup();
    render(<Home />);

    expect(screen.getAllByRole('button', { name: /explore experiences/i }).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /explore experiences/i }));
    expect(screen.getByText(/nothing in this list is paid for or recommended by us/i)).toBeInTheDocument();
  });

  it('offers a language selector and a natural problem prompt', () => {
    render(<Home />);

    expect(screen.getByRole('combobox', { name: /language/i })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /start with what.s on your mind/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /get help/i }).length).toBeGreaterThan(0);
  });

  it('switches the shell to Egyptian Arabic and right-to-left layout', async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');

    expect(screen.getByRole('heading', { name: /محتاج تخلّص إيه النهارده/i })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });
});




