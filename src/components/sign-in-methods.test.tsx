import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend } from '@/test/fake-backend';
import { accountCopy } from './account-copy';
import { AccountPanel } from './account-panel';

const t = accountCopy.en;
const show = () => render(<AccountPanel language="en" backend={fakeBackend()} session={null} onBack={() => {}} onDeleted={() => {}} />);
const buttons = () => ({
  email: screen.queryByRole('button', { name: t.sendLink }),
  apple: screen.queryByRole('button', { name: t.apple }),
  google: screen.queryByRole('button', { name: t.google }),
});

describe('the ways to sign in that are offered', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is all three when nothing says otherwise', () => {
    show();
    for (const button of Object.values(buttons())) expect(button).toBeInTheDocument();
  });

  it('is only what has been set up, so no button fails', () => {
    vi.stubEnv('NEXT_PUBLIC_SIGN_IN_METHODS', 'google');
    show();
    expect(buttons().google).toBeInTheDocument();
    expect(buttons().apple).not.toBeInTheDocument();
    expect(buttons().email).not.toBeInTheDocument();
    expect(screen.queryByText(t.or)).not.toBeInTheDocument();
  });

  it('can be Google and email', () => {
    vi.stubEnv('NEXT_PUBLIC_SIGN_IN_METHODS', ' email, google ');
    show();
    expect(buttons().email).toBeInTheDocument();
    expect(buttons().google).toBeInTheDocument();
    expect(buttons().apple).not.toBeInTheDocument();
  });

  it('ignores a setting that names none of them', () => {
    vi.stubEnv('NEXT_PUBLIC_SIGN_IN_METHODS', 'gogle');
    show();
    for (const button of Object.values(buttons())) expect(button).toBeInTheDocument();
  });
});
