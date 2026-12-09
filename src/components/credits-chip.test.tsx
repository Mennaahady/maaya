import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/lib/backend';
import { fakeBackend } from '@/test/fake-backend';
import HomeScreen from './home-screen';
import { CreditsChip } from './credits-chip';

vi.mock('@/lib/backend', () => ({ getBackend: vi.fn(() => null) }));

describe('CreditsChip', () => {
  it('shows the count, and with none says to add a story to earn some', () => {
    render(<CreditsChip language="en" count={0} onClick={() => {}} />);
    const button = screen.getByRole('button', { name: /No extra AI questions yet\. Add your story to earn some\./ });
    expect(button).toHaveTextContent('0');
    expect(button).toHaveTextContent('Add story');
  });

  it('names the balance when there is one, and still points to adding a story', () => {
    render(<CreditsChip language="en" count={3} onClick={() => {}} />);
    const button = screen.getByRole('button', { name: /You have 3 extra AI questions banked\. Add a story to earn more\./ });
    expect(button).toHaveTextContent('3');
    expect(button).not.toHaveTextContent('Add story');
  });

  it('works in Egyptian Arabic with Arabic digits', () => {
    render(<CreditsChip language="ar" count={12} onClick={() => {}} />);
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('١٢');
    expect(button.getAttribute('aria-label')).toMatch(/[؀-ۿ]/);
  });

  it('calls onClick, and shows nothing until the count is known', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<CreditsChip language="en" count={null} onClick={onClick} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<CreditsChip language="en" count={0} onClick={onClick} />);
    await userEvent.setup().click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('never says verified or promises a number', () => {
    const { container } = render(<CreditsChip language="en" count={0} onClick={() => {}} />);
    expect(container.innerHTML + (screen.getByRole('button').getAttribute('aria-label') ?? '')).not.toMatch(/verified/i);
  });
});

describe('the chip in the top bar', () => {
  const signedIn = { userId: 'u1', email: 'a@example.com' };

  it('shows when signed in, and opens the share form', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedIn) }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    const chip = await screen.findByRole('button', { name: /extra AI questions/i });
    expect(chip).toHaveTextContent('0');
    await user.click(chip);
    expect(await screen.findByLabelText(/what were you trying to get done/i)).toBeInTheDocument();
  });

  it('shows the balance from the account', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedIn), aiCredits: vi.fn().mockResolvedValue({ ok: true, value: 20 }) }));
    render(<HomeScreen />);
    expect(await screen.findByRole('button', { name: /You have 20 extra AI questions banked/ })).toBeInTheDocument();
  });

  it('is not there when signed out, when there are no accounts, or when the balance cannot be read', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend());
    const out = render(<HomeScreen />);
    await Promise.resolve();
    expect(screen.queryByRole('button', { name: /extra AI questions/i })).not.toBeInTheDocument();
    out.unmount();

    vi.mocked(getBackend).mockReturnValue(null);
    const none = render(<HomeScreen />);
    expect(screen.queryByRole('button', { name: /extra AI questions/i })).not.toBeInTheDocument();
    none.unmount();

    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedIn), aiCredits: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) }));
    render(<HomeScreen />);
    await screen.findByRole('button', { name: /^account$/i });
    await Promise.resolve();
    expect(screen.queryByRole('button', { name: /extra AI questions/i })).not.toBeInTheDocument();
  });
});
