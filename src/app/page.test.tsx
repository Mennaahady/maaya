import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Home, { generateMetadata } from './page';

afterEach(() => vi.unstubAllEnvs());

describe('the home page address', () => {
  // A link with ?utm_source=linkedin must count as the home page, not as a page of its own, in search and in link previews.
  it('names the plain home page as its own canonical address, whatever tags a shared link carries', () => {
    vi.stubEnv('SITE_URL', 'https://maaya.example');
    expect(generateMetadata().alternates?.canonical).toBe('https://maaya.example/');
  });

  it('names none while the site address is not set, rather than guess one', () => {
    vi.stubEnv('SITE_URL', '');
    expect(generateMetadata().alternates).toBeUndefined();
  });
});

describe('home navigator shell', () => {
  it('leads with people figuring out everyday life together', () => {
    render(<Home />);

    expect(screen.getByRole('heading', { name: /life in egypt, made simpler/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /start here/i })).toBeInTheDocument();
  });

  it('keeps helpful information in the background of lived experience', async () => {
    const user = userEvent.setup();
    render(<Home />);

    expect(screen.getAllByRole('button', { name: /explore experiences/i }).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /explore experiences/i }));
  });

  it('offers a language selector and a natural problem prompt', () => {
    render(<Home />);

    expect(screen.getByRole('combobox', { name: /language/i })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /what do you need help with/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /get help/i }).length).toBeGreaterThan(0);
  });

  it('switches the shell to Egyptian Arabic and right-to-left layout', async () => {
    const user = userEvent.setup();
    render(<Home />);

    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');

    expect(screen.getByRole('heading', { name: /حياتك في مصر، أبسط/i })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });
});




