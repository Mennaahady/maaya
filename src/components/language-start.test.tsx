import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';

vi.mock('@/lib/backend', () => ({ getBackend: vi.fn(() => null) }));

const phoneSays = (languages: string[]) => vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);

beforeEach(() => window.localStorage.setItem('maaya.welcome.v1', 'seen'));
afterEach(() => { window.localStorage.clear(); vi.restoreAllMocks(); });

describe('the language the site starts in', () => {
  it('starts in Arabic on a phone set to Arabic', async () => {
    phoneSays(['ar-EG', 'en-US']);
    render(<HomeScreen />);
    expect(await screen.findByRole('heading', { name: /محتاج تخلّص إيه النهارده/ })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('starts in English on a phone set to English', () => {
    phoneSays(['en-US']);
    render(<HomeScreen />);
    expect(screen.getByRole('heading', { name: /what do you need to get done today/i })).toBeInTheDocument();
  });

  it('remembers a language chosen on an earlier visit', async () => {
    phoneSays(['en-US']);
    const user = userEvent.setup();
    const first = render(<HomeScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');
    first.unmount();
    render(<HomeScreen />);
    expect(await screen.findByRole('heading', { name: /محتاج تخلّص إيه النهارده/ })).toBeInTheDocument();
  });

  it('keeps English when chosen, even on an Arabic phone', async () => {
    phoneSays(['ar-EG']);
    const user = userEvent.setup();
    const first = render(<HomeScreen />);
    await user.selectOptions(await screen.findByRole('combobox', { name: /اللغة/ }), 'en');
    first.unmount();
    render(<HomeScreen />);
    expect(await screen.findByRole('heading', { name: /what do you need to get done today/i })).toBeInTheDocument();
  });
});
