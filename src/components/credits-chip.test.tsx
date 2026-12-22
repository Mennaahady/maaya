import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { fakeBackend } from '@/test/fake-backend';
import HomeScreen from './home-screen';
import { CreditsChip } from './credits-chip';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
const sale = vi.hoisted(() => ({ on: false }));
vi.mock('@/features/plus/monetization', () => ({ get MONETIZATION() { return sale.on; } }));

describe('CreditsChip', () => {
  it('is not there with none: a zero reads as if nothing can be asked', () => {
    render(<CreditsChip language="en" count={0} onClick={() => {}} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says what the number counts', () => {
    const { rerender } = render(<CreditsChip language="en" count={3} onClick={() => {}} />);
    expect(screen.getByRole('button', { name: /You have 3 extra AI questions banked\. Add a story to earn more\./ })).toHaveTextContent('3free answers');
    rerender(<CreditsChip language="en" count={1} onClick={() => {}} />);
    expect(screen.getByRole('button')).toHaveTextContent('1free answer');
    expect(screen.getByRole('button')).not.toHaveTextContent('answers');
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
    rerender(<CreditsChip language="en" count={2} onClick={onClick} />);
    await userEvent.setup().click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('never says verified or promises a number', () => {
    const { container } = render(<CreditsChip language="en" count={2} onClick={() => {}} />);
    expect(container.innerHTML + (screen.getByRole('button').getAttribute('aria-label') ?? '')).not.toMatch(/verified/i);
  });
});

// The chip is part of what is sold, so it shows only while the switch is on (see the home screen test for it off).
describe('the chip in the top bar', () => {
  const signedIn = { userId: 'u1', email: 'a@example.com' };
  beforeEach(() => { sale.on = true; });
  afterEach(() => { sale.on = false; });

  it('shows when signed in, and opens the share form', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedIn), aiCredits: vi.fn().mockResolvedValue({ ok: true, value: 4 }) }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    const chip = await screen.findByRole('button', { name: /extra AI questions/i });
    expect(chip).toHaveTextContent('4');
    await user.click(chip);
    expect(await screen.findByLabelText(/what were you trying to get done/i)).toBeInTheDocument();
  });

  it('shows the balance from the account', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedIn), aiCredits: vi.fn().mockResolvedValue({ ok: true, value: 20 }) }));
    render(<HomeScreen />);
    expect(await screen.findByRole('button', { name: /You have 20 extra AI questions banked/ })).toBeInTheDocument();
  });

  it('is not there for someone with Plus, who has no limit to count', async () => {
    const aiCredits = vi.fn().mockResolvedValue({ ok: true, value: 20 });
    const plusUntil = vi.fn().mockResolvedValue({ ok: true, value: '2999-01-01T00:00:00Z' });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue(signedIn), aiCredits, plusUntil }));
    render(<HomeScreen />);
    await screen.findByRole('button', { name: /^account$/i });
    await waitFor(() => expect(plusUntil).toHaveBeenCalled());
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(screen.queryByRole('button', { name: /extra AI questions/i })).not.toBeInTheDocument();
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
